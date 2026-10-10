"use client";

import { useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { FactionOverview } from "@/lib/faction-management";
import { cn } from "@/lib/utils";

interface Props {
  data: FactionOverview;
  onChanged: () => Promise<void>;
}

/**
 * Le chef choisit ses adjoints parmi les membres de la faction. Un compte
 * peut avoir plusieurs personnages dans la faction : on liste les comptes.
 */
export function DeputiesPanel({ data, onChanged }: Props) {
  const accounts = useMemo(() => {
    const byUser = new Map<string, { userId: string; name: string; account: string | null; grade: string }>();
    for (const m of data.members) {
      if (m.isChef || byUser.has(m.userId)) continue;
      byUser.set(m.userId, { userId: m.userId, name: m.name, account: m.account, grade: m.gradeName });
    }
    return [...byUser.values()];
  }, [data.members]);

  const [selected, setSelected] = useState<Set<string>>(() => new Set(data.faction.deputies.map((d) => d.userId)));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const original = new Set(data.faction.deputies.map((d) => d.userId));
  const dirty = selected.size !== original.size || [...selected].some((id) => !original.has(id));

  const toggle = (userId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch(`/faction-management/${data.faction.slug}/deputies`, {
        method: "PATCH",
        body: JSON.stringify({ deputyIds: [...selected] }),
      });
      await onChanged();
      setMessage({ ok: true, text: "Adjoints enregistrés." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Échec de l'enregistrement." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-gray-400">
        Tes adjoints ont les mêmes pouvoirs que toi sur la faction, sauf nommer des adjoints. Ils
        restent eux aussi limités aux grades situés sous le leur.
      </p>
      {accounts.length === 0 ? (
        <div className="panel-flat p-8 text-center text-gray-400">
          Personne d&apos;autre dans la faction pour l&apos;instant.
        </div>
      ) : (
        <ul className="panel-flat divide-y divide-line/60">
          {accounts.map((a) => (
            <li key={a.userId} className="even:bg-[#111114]">
              <label className="flex cursor-pointer items-center gap-4 px-4 py-3">
                <input
                  type="checkbox"
                  checked={selected.has(a.userId)}
                  onChange={() => toggle(a.userId)}
                  className="h-4 w-4 accent-[#e5392f]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-white">{a.name}</span>
                  <span className="block text-xs text-gray-500">
                    {a.grade}
                    {a.account ? ` · ${a.account}` : ""}
                  </span>
                </span>
                {selected.has(a.userId) && (
                  <span className="label-mono border border-line-strong px-1.5 text-[9px] text-gray-300">Adjoint</span>
                )}
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="font-display bg-redlake-glow px-6 py-2.5 text-sm font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#ff4a3f] disabled:opacity-40"
        >
          {saving ? "Enregistrement…" : "Enregistrer les adjoints"}
        </button>
        {message && <span className={cn("text-sm", message.ok ? "text-green-400" : "text-red-300")}>{message.text}</span>}
      </div>
    </div>
  );
}
