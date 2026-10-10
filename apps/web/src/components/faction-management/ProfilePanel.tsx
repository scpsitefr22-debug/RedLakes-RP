"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { FactionOverview } from "@/lib/faction-management";
import { cn } from "@/lib/utils";

interface Props {
  data: FactionOverview;
  onChanged: () => Promise<void>;
}

const FIELD =
  "w-full border border-line bg-black/40 px-3 py-2.5 text-sm text-white outline-none transition-colors placeholder:text-gray-600 focus:border-redlake-glow";

/** La fiche publique de la faction (/factions/…), modifiable par son chef et ses adjoints. */
export function ProfilePanel({ data, onChanged }: Props) {
  const { faction } = data;
  const [tagline, setTagline] = useState(faction.tagline ?? "");
  const [description, setDescription] = useState(faction.description ?? "");
  const [history, setHistory] = useState(faction.history ?? "");
  const [objectives, setObjectives] = useState(faction.objectives.join("\n"));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await apiFetch<{ updated: boolean }>(`/faction-management/${faction.slug}/profile`, {
        method: "PATCH",
        body: JSON.stringify({
          tagline,
          description,
          history,
          objectives: objectives.split("\n").map((o) => o.trim()).filter(Boolean),
        }),
      });
      await onChanged();
      setMessage({ ok: true, text: res.updated ? "Fiche enregistrée." : "Rien n'a changé." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Échec de l'enregistrement." });
    } finally {
      setSaving(false);
    }
  };

  const label = (text: string, hint?: string) => (
    <span className="mb-1.5 flex items-baseline justify-between gap-3">
      <span className="label-mono text-[10px] text-gray-400">{text}</span>
      {hint && <span className="text-[11px] text-gray-600">{hint}</span>}
    </span>
  );

  return (
    <form onSubmit={save} className="panel-flat space-y-5 p-6">
      <label className="block">
        {label("Slogan", `${tagline.length}/160`)}
        <input value={tagline} maxLength={160} onChange={(e) => setTagline(e.target.value)} className={FIELD} />
      </label>
      <label className="block">
        {label("Description", "Le résumé affiché sur la liste des factions")}
        <textarea value={description} maxLength={3000} rows={4} onChange={(e) => setDescription(e.target.value)} className={FIELD} />
      </label>
      <label className="block">
        {label("Historique")}
        <textarea value={history} maxLength={10000} rows={8} onChange={(e) => setHistory(e.target.value)} className={FIELD} />
      </label>
      <label className="block">
        {label("Objectifs", "Un objectif par ligne")}
        <textarea value={objectives} rows={5} onChange={(e) => setObjectives(e.target.value)} className={FIELD} />
      </label>

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button
          type="submit"
          disabled={saving}
          className="font-display bg-redlake-glow px-6 py-2.5 text-sm font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#ff4a3f] disabled:opacity-50"
        >
          {saving ? "Enregistrement…" : "Enregistrer la fiche"}
        </button>
        <Link href={`/factions/${faction.slug}`} className="text-sm text-gray-400 hover:text-white">
          Voir la page publique →
        </Link>
        {message && <span className={cn("text-sm", message.ok ? "text-green-400" : "text-red-300")}>{message.text}</span>}
      </div>
    </form>
  );
}
