"use client";

import { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { FactionOverview } from "@/lib/faction-management";
import { cn } from "@/lib/utils";
import { branchName, compareGrades } from "./grade-order";

interface Props {
  data: FactionOverview;
  accent: string;
  onChanged: () => Promise<void>;
}

/**
 * Changer le grade d'un membre. Seuls les grades sous celui du responsable
 * sont proposés, et seuls les membres sous lui sont modifiables ; les autres
 * lignes restent visibles mais grisées, avec la raison.
 */
export function MembersPanel({ data, accent, onChanged }: Props) {
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});

  const gradeIndex = useMemo(() => {
    const sorted = [...data.grades].sort(compareGrades);
    return new Map(sorted.map((g, i) => [g.id, i]));
  }, [data.grades]);

  const assignable = useMemo(
    () => data.grades.filter((g) => data.assignableGradeIds.includes(g.id)).sort(compareGrades),
    [data.grades, data.assignableGradeIds],
  );
  const branches = useMemo(() => [...new Set(assignable.map((g) => g.branch))], [assignable]);

  const members = useMemo(
    () =>
      [...data.members].sort(
        (a, b) =>
          (a.gradeId ? (gradeIndex.get(a.gradeId) ?? 999) : 999) -
            (b.gradeId ? (gradeIndex.get(b.gradeId) ?? 999) : 999) || a.name.localeCompare(b.name, "fr"),
      ),
    [data.members, gradeIndex],
  );

  const apply = async (playerId: string) => {
    const gradeId = choice[playerId];
    if (!gradeId) return;
    setBusy(playerId);
    try {
      await apiFetch(`/faction-management/${data.faction.slug}/members/${playerId}/grade`, {
        method: "PATCH",
        body: JSON.stringify({ gradeId }),
      });
      setFeedback((f) => ({ ...f, [playerId]: { ok: true, text: "Grade changé." } }));
      setChoice((c) => ({ ...c, [playerId]: "" }));
      await onChanged();
    } catch (err) {
      setFeedback((f) => ({
        ...f,
        [playerId]: { ok: false, text: err instanceof Error ? err.message : "Échec." },
      }));
    } finally {
      setBusy(null);
    }
  };

  if (!members.length) {
    return (
      <div className="panel-flat p-8 text-center text-gray-400">
        Aucun personnage dans la faction pour l&apos;instant. Le recrutement se fait en jeu.
      </div>
    );
  }

  return (
    <div className="panel-flat overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="sticky top-0 z-10 bg-[#0d1117]">
          <tr className="border-b border-line">
            <th className="label-mono w-10 px-4 py-3 text-[10px] font-normal text-gray-500">#</th>
            <th className="label-mono px-4 py-3 text-[10px] font-normal text-gray-500">Personnage</th>
            <th className="label-mono px-4 py-3 text-[10px] font-normal text-gray-500">Grade actuel</th>
            <th className="label-mono px-4 py-3 text-[10px] font-normal text-gray-500">Nouveau grade</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m, i) => (
            <tr
              key={m.playerId}
              className={cn("border-b border-line/60 align-top even:bg-[#111114]", !m.editable && "text-gray-500")}
            >
              <td className="label-mono px-4 py-3 text-[11px] tabular-nums text-gray-500">{i + 1}</td>
              <td className="px-4 py-3">
                <p className={cn("font-semibold", m.editable ? "text-white" : "text-gray-400")}>{m.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                  {m.account && <span>{m.account}</span>}
                  {m.isChef && (
                    <span className="label-mono border px-1.5 text-[9px]" style={{ color: accent, borderColor: `${accent}80` }}>
                      Chef
                    </span>
                  )}
                  {m.isDeputy && (
                    <span className="label-mono border border-line-strong px-1.5 text-[9px] text-gray-300">Adjoint</span>
                  )}
                  {!m.active && <span className="label-mono text-[9px] text-gray-600">personnage inactif</span>}
                </p>
              </td>
              <td className={cn("px-4 py-3", m.editable ? "text-gray-200" : "text-gray-500")}>{m.gradeName}</td>
              <td className="px-4 py-3">
                {m.editable ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={choice[m.playerId] ?? ""}
                      onChange={(e) => setChoice((c) => ({ ...c, [m.playerId]: e.target.value }))}
                      className="min-w-[200px] border border-line bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-redlake-glow"
                      aria-label={`Nouveau grade pour ${m.name}`}
                    >
                      <option value="">Choisir un grade…</option>
                      {branches.map((branch) => {
                        const options = assignable
                          .filter((g) => g.branch === branch && g.id !== m.gradeId)
                          .map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ));
                        return branches.length > 1 ? (
                          <optgroup key={branch} label={branchName(branch, data.faction.name)}>
                            {options}
                          </optgroup>
                        ) : (
                          options
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      disabled={!choice[m.playerId] || busy === m.playerId}
                      onClick={() => apply(m.playerId)}
                      className="font-display bg-redlake-glow px-3 py-1.5 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#ff4a3f] disabled:bg-transparent disabled:text-gray-600 disabled:outline disabled:outline-1 disabled:outline-line"
                    >
                      {busy === m.playerId ? "…" : "Appliquer"}
                    </button>
                    {feedback[m.playerId] && (
                      <span className={cn("text-xs", feedback[m.playerId].ok ? "text-green-400" : "text-red-300")}>
                        {feedback[m.playerId].text}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    {m.lockedReason}
                  </p>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
