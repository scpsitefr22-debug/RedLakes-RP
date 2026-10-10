"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Layers, Lock, PenLine, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getFactionTheme } from "@/lib/faction-theme";
import {
  LEADER_ROLE_LABELS,
  type FactionOverview,
  type LedFaction,
} from "@/lib/faction-management";
import { MembersPanel } from "@/components/faction-management/MembersPanel";
import { HierarchyPanel } from "@/components/faction-management/HierarchyPanel";
import { ProfilePanel } from "@/components/faction-management/ProfilePanel";
import { DeputiesPanel } from "@/components/faction-management/DeputiesPanel";
import { cn } from "@/lib/utils";

type Tab = "membres" | "hierarchie" | "fiche" | "adjoints";

/**
 * « Ma faction » : le chef et ses adjoints gèrent leur faction eux-mêmes
 * (membres, hiérarchie, fiche publique, adjoints). Toutes les règles sont
 * vérifiées par l'API ; cette page ne fait que proposer ce qui est permis.
 */
export default function MaFactionPage() {
  const [factions, setFactions] = useState<LedFaction[] | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [data, setData] = useState<FactionOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("membres");

  useEffect(() => {
    apiFetch<LedFaction[]>("/faction-management/mine")
      .then((list) => {
        setFactions(list);
        // Sa propre faction d'abord ; l'admin voit toutes les factions.
        const own = list.find((f) => f.role === "CHEF" || f.role === "ADJOINT") ?? list[0];
        setSlug(own?.slug ?? null);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const load = useCallback(async (target: string) => {
    try {
      setError(null);
      setData(await apiFetch<FactionOverview>(`/faction-management/${target}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chargement impossible.");
    }
  }, []);

  useEffect(() => {
    if (slug) void load(slug);
  }, [slug, load]);

  const reload = useCallback(() => (slug ? load(slug) : Promise.resolve()), [slug, load]);

  if (factions === null && !error) {
    return <p className="mx-auto max-w-6xl px-4 py-24 text-center text-gray-400">Chargement…</p>;
  }

  if (factions && factions.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="panel-elevated p-10">
          <Lock className="mx-auto mb-4 h-8 w-8 text-gray-500" />
          <h1 className="font-display text-3xl font-extrabold text-white">Aucune faction à gérer</h1>
          <p className="mt-3 text-gray-400">
            Cette page est réservée au chef et aux adjoints d&apos;une faction. Le staff désigne le
            chef ; le chef nomme ses adjoints.
          </p>
          <Link href="/dashboard" className="label-mono mt-6 inline-block text-[11px] text-redlake-glow hover:underline">
            Retour au tableau de bord →
          </Link>
        </div>
      </div>
    );
  }

  const accent = getFactionTheme(data?.faction.slug ?? slug).color;
  const tabs: { id: Tab; label: string; icon: typeof Users; show: boolean }[] = [
    { id: "membres", label: `Membres${data ? ` (${data.members.length})` : ""}`, icon: Users, show: true },
    { id: "hierarchie", label: "Hiérarchie", icon: Layers, show: true },
    { id: "fiche", label: "Fiche publique", icon: PenLine, show: true },
    { id: "adjoints", label: "Adjoints", icon: Crown, show: Boolean(data?.viewer.canNameDeputies) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8">
        <p className="label-mono mb-3 flex items-center gap-2" style={{ color: accent }}>
          <span className="h-px w-8" style={{ background: accent }} aria-hidden />
          Gestion de faction{data ? ` — ${LEADER_ROLE_LABELS[data.viewer.role]}` : ""}
        </p>
        <h1 className="font-display text-5xl font-extrabold text-white">{data?.faction.name ?? "Ma faction"}</h1>
        {data && (
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <p className="text-gray-400">
              Ton grade :{" "}
              <span className="text-white">{data.viewer.gradeName ?? (data.viewer.role === "ADMIN" ? "accès administration" : "aucun")}</span>
            </p>
            <p className="text-gray-400">
              Chef : <span className="text-white">{data.faction.chef?.name ?? "non désigné"}</span>
            </p>
            <p className="text-gray-400">
              Adjoints :{" "}
              <span className="text-white">
                {data.faction.deputies.length ? data.faction.deputies.map((d) => d.name ?? "—").join(", ") : "aucun"}
              </span>
            </p>
          </div>
        )}
        <p className="mt-3 max-w-3xl text-sm text-gray-500">
          Le recrutement se fait en jeu. Ici, tu organises ta faction : grades de tes membres, ordre de
          ta hiérarchie et fiche publique — toujours sous ton propre grade.
        </p>
      </div>

      {factions && factions.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" aria-label="Faction gérée">
          {factions.map((f) => (
            <button
              key={f.slug}
              type="button"
              onClick={() => {
                setData(null);
                setSlug(f.slug);
              }}
              aria-pressed={slug === f.slug}
              className={cn(
                "border px-3 py-1.5 text-sm transition-colors",
                slug === f.slug ? "border-redlake-glow bg-redlake-glow/15 text-white" : "border-line text-gray-400 hover:text-white",
              )}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="mb-6 border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-300">{error}</p>
      )}

      {data && (
        <>
          <div role="tablist" className="mb-6 flex flex-wrap gap-1 border-b border-line">
            {tabs
              .filter((t) => t.show)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "font-display -mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold uppercase tracking-[0.1em] transition-colors",
                    tab === t.id ? "text-white" : "border-transparent text-gray-500 hover:text-gray-200",
                  )}
                  style={tab === t.id ? { borderColor: accent } : undefined}
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </button>
              ))}
          </div>

          {tab === "membres" && <MembersPanel data={data} accent={accent} onChanged={reload} />}
          {tab === "hierarchie" && <HierarchyPanel data={data} accent={accent} onChanged={reload} />}
          {tab === "fiche" && <ProfilePanel data={data} onChanged={reload} />}
          {tab === "adjoints" && data.viewer.canNameDeputies && <DeputiesPanel data={data} onChanged={reload} />}
        </>
      )}
    </div>
  );
}
