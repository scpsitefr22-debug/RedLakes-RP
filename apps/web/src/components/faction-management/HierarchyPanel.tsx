"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { clearanceBadgeClass } from "@/lib/clearance";
import { formatDollars } from "@/lib/faction-stats";
import type { FactionOverview, ManagedGrade } from "@/lib/faction-management";
import { cn } from "@/lib/utils";
import { branchName, compareGrades } from "./grade-order";

interface Props {
  data: FactionOverview;
  accent: string;
  onChanged: () => Promise<void>;
}

type Draft = Record<string, { sortOrder: number; archived: boolean }>;

function initialDraft(grades: ManagedGrade[]): Draft {
  return Object.fromEntries(grades.map((g) => [g.id, { sortOrder: g.sortOrder, archived: g.archived }]));
}

/**
 * Ranger la hiérarchie : les grades sous celui du responsable échangent leurs
 * places entre eux (les grades au-dessus ne bougent jamais), et peuvent être
 * retirés du site puis remis. Rien n'est écrit avant « Enregistrer ».
 */
export function HierarchyPanel({ data, accent, onChanged }: Props) {
  const [draft, setDraft] = useState<Draft>(() => initialDraft(data.grades));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const isAdmin = data.viewer.role === "ADMIN";

  // Grades rechargés (après un enregistrement) : le brouillon repart de la base.
  const signature = data.grades.map((g) => `${g.id}:${g.updatedAt}`).join("|");
  const [draftSignature, setDraftSignature] = useState(signature);
  if (draftSignature !== signature) {
    setDraftSignature(signature);
    setDraft(initialDraft(data.grades));
  }

  const view = useMemo(
    () => data.grades.map((g) => ({ ...g, sortOrder: draft[g.id].sortOrder, archived: draft[g.id].archived })),
    [data.grades, draft],
  );
  const branches = useMemo(() => {
    const active = view.filter((g) => !g.archived).sort(compareGrades);
    return [...new Set(active.map((g) => g.branch))].map((branch) => ({
      branch,
      grades: active.filter((g) => g.branch === branch),
    }));
  }, [view]);
  const retired = useMemo(() => view.filter((g) => g.archived).sort(compareGrades), [view]);

  const changes = data.grades
    .filter((g) => draft[g.id].sortOrder !== g.sortOrder || draft[g.id].archived !== g.archived)
    .map((g) => ({
      id: g.id,
      updatedAt: g.updatedAt,
      ...(draft[g.id].sortOrder !== g.sortOrder ? { sortOrder: draft[g.id].sortOrder } : {}),
      ...(draft[g.id].archived !== g.archived ? { archived: draft[g.id].archived } : {}),
    }));

  /** Échange la place d'un grade avec le plus proche grade modifiable au-dessus ou en dessous. */
  const move = (list: ManagedGrade[], id: string, direction: -1 | 1) => {
    const index = list.findIndex((g) => g.id === id);
    let j = index + direction;
    while (j >= 0 && j < list.length && !list[j].manageable) j += direction;
    if (j < 0 || j >= list.length) return;
    const other = list[j];
    setDraft((d) => ({
      ...d,
      [id]: { ...d[id], sortOrder: d[other.id].sortOrder },
      [other.id]: { ...d[other.id], sortOrder: d[id].sortOrder },
    }));
    setMessage(null);
  };

  const canMove = (list: ManagedGrade[], id: string, direction: -1 | 1) => {
    let j = list.findIndex((g) => g.id === id) + direction;
    while (j >= 0 && j < list.length && !list[j].manageable) j += direction;
    return j >= 0 && j < list.length;
  };

  const setArchived = (id: string, archived: boolean) => {
    setDraft((d) => ({ ...d, [id]: { ...d[id], archived } }));
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch(`/faction-management/${data.faction.slug}/hierarchy`, {
        method: "PATCH",
        body: JSON.stringify({ changes }),
      });
      await onChanged();
      setMessage({ ok: true, text: "Hiérarchie enregistrée." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Échec de l'enregistrement." });
    } finally {
      setSaving(false);
    }
  };

  const row = (g: ManagedGrade, rank: number | null, list: ManagedGrade[] | null) => {
    const own = g.id === data.viewer.gradeId;
    const retireBlocked = !isAdmin && g.playerCount > 0;
    return (
      <tr key={g.id} className={cn("border-b border-line/60 even:bg-[#111114]", !g.manageable && "text-gray-500")}>
        <td className="label-mono w-12 px-4 py-2.5 text-[11px] tabular-nums text-gray-500">{rank ?? "—"}</td>
        <td className="px-4 py-2.5">
          <span className={cn("font-semibold", g.manageable ? "text-white" : "text-gray-400")}>{g.name}</span>
          {own && (
            <span className="label-mono ml-2 border px-1.5 text-[9px]" style={{ color: accent, borderColor: `${accent}80` }}>
              Ton grade
            </span>
          )}
        </td>
        <td className="px-4 py-2.5">
          <span className={cn("label-mono border px-1.5 py-0.5 text-[10px]", clearanceBadgeClass(g.clearanceLevel))}>
            Hab. {g.clearanceLevel}
          </span>
        </td>
        <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-gray-300">
          {g.pay ? `${formatDollars(g.pay)} / sem.` : <span className="text-gray-600">—</span>}
        </td>
        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-400">
          {g.playerCount ? `${g.playerCount} perso.` : <span className="text-gray-600">aucun</span>}
        </td>
        <td className="px-4 py-2.5">
          {g.manageable ? (
            <div className="flex items-center justify-end gap-1.5">
              {list && (
                <>
                  <button
                    type="button"
                    onClick={() => move(list, g.id, -1)}
                    disabled={!canMove(list, g.id, -1)}
                    className="border border-line p-1.5 text-gray-300 transition-colors hover:border-line-strong hover:text-white disabled:opacity-30"
                    aria-label={`Monter ${g.name}`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(list, g.id, 1)}
                    disabled={!canMove(list, g.id, 1)}
                    className="border border-line p-1.5 text-gray-300 transition-colors hover:border-line-strong hover:text-white disabled:opacity-30"
                    aria-label={`Descendre ${g.name}`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              {g.archived ? (
                <button
                  type="button"
                  onClick={() => setArchived(g.id, false)}
                  className="border border-line px-2.5 py-1 text-xs text-gray-200 transition-colors hover:border-line-strong hover:text-white"
                >
                  Remettre
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setArchived(g.id, true)}
                  disabled={retireBlocked}
                  title={retireBlocked ? "Encore porté par des personnages : change d'abord leur grade." : undefined}
                  className="border border-line px-2.5 py-1 text-xs text-gray-400 transition-colors hover:border-red-400/50 hover:text-red-300 disabled:opacity-30"
                >
                  Retirer
                </button>
              )}
            </div>
          ) : (
            <p className="flex items-center justify-end gap-1.5 text-xs text-gray-600">
              <Lock className="h-3.5 w-3.5" />
              {own ? "Ton grade" : "Au-dessus de toi"}
            </p>
          )}
        </td>
      </tr>
    );
  };

  const head = (
    <thead className="sticky top-0 z-10 bg-[#0d1117]">
      <tr className="border-b border-line">
        {["Rang", "Grade", "Habilitation", "Salaire", "Porté par", ""].map((label) => (
          <th key={label} className="label-mono px-4 py-3 text-[10px] font-normal text-gray-500">
            {label}
          </th>
        ))}
      </tr>
    </thead>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-gray-400">
          Les grades sous le tien échangent leurs places entre eux ; ceux au-dessus ne bougent pas.
          Retirer un grade le masque du site sans rien effacer — impossible tant qu&apos;un personnage le porte.
          Habilitations, salaires et accès restent réglés par le staff.
        </p>
        <div className="flex items-center gap-2">
          {message && <span className={cn("text-sm", message.ok ? "text-green-400" : "text-red-300")}>{message.text}</span>}
          {changes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDraft(initialDraft(data.grades));
                setMessage(null);
              }}
              className="border border-line px-4 py-2 text-sm text-gray-300 hover:text-white"
            >
              Annuler
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!changes.length || saving}
            className="font-display bg-redlake-glow px-5 py-2 text-sm font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#ff4a3f] disabled:opacity-40"
          >
            {saving ? "Enregistrement…" : changes.length ? `Enregistrer (${changes.length})` : "Enregistrer"}
          </button>
        </div>
      </div>

      {branches.map(({ branch, grades }) => (
        <section key={branch}>
          {branches.length > 1 && (
            <h3 className="label-mono mb-2 flex items-center gap-3 text-[11px] text-gray-400">
              {branchName(branch, data.faction.name)}
              <span className="h-px flex-1 bg-line" aria-hidden />
            </h3>
          )}
          <div className="panel-flat overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              {head}
              <tbody>{grades.map((g, i) => row(g, i + 1, grades))}</tbody>
            </table>
          </div>
        </section>
      ))}

      {retired.length > 0 && (
        <section>
          <h3 className="label-mono mb-2 flex items-center gap-3 text-[11px] text-gray-500">
            Métiers retirés
            <span className="h-px flex-1 bg-line" aria-hidden />
          </h3>
          <div className="panel-flat overflow-x-auto opacity-80">
            <table className="w-full min-w-[760px] text-left text-sm">
              {head}
              <tbody>{retired.map((g) => row(g, null, null))}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
