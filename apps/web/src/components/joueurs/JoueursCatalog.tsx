"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { isFoundationFaction } from "@/lib/matricule";

interface ApiPlayer {
  id: string;
  matricule?: string | null;
  grade: string;
  gradeTitre?: string;
  faction: string;
  teamName?: string | null;
  rpFirstName?: string | null;
  rpLastName?: string | null;
  reputation: number;
  medals: string[];
  roleUpdatedAt?: string;
  user: { minecraftUsername: string | null; username: string | null; avatarUrl: string };
}

/** Identifiant à afficher/utiliser dans les liens — pseudo Minecraft, ou pseudo de connexion s'il n'a pas encore lié Minecraft. */
function identifierOf(p: ApiPlayer) {
  return p.user.minecraftUsername ?? p.user.username ?? "";
}

type SortMode = "recent" | "reputation" | "name";

const SORT_LABELS: Record<SortMode, string> = {
  recent: "Activité récente",
  reputation: "Réputation",
  name: "Nom",
};

export function JoueursCatalog({ players }: { players: ApiPlayer[] }) {
  const [query, setQuery] = useState("");
  const [factionFilter, setFactionFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("recent");

  const factions = useMemo(
    () => [...new Set(players.map((p) => p.faction).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")),
    [players],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = players.filter((p) => {
      if (factionFilter && p.faction !== factionFilter) return false;
      if (!q) return true;
      const name = [p.rpFirstName, p.rpLastName].filter(Boolean).join(" ");
      return (
        name.toLowerCase().includes(q) ||
        (p.matricule ?? "").toLowerCase().includes(q) ||
        identifierOf(p).toLowerCase().includes(q) ||
        `${p.grade} ${p.gradeTitre ?? ""}`.toLowerCase().includes(q)
      );
    });
    list = [...list].sort((a, b) => {
      if (sort === "reputation") return b.reputation - a.reputation;
      if (sort === "name") {
        const nameA = [a.rpFirstName, a.rpLastName].filter(Boolean).join(" ") || identifierOf(a);
        const nameB = [b.rpFirstName, b.rpLastName].filter(Boolean).join(" ") || identifierOf(b);
        return nameA.localeCompare(nameB, "fr");
      }
      return new Date(b.roleUpdatedAt ?? 0).getTime() - new Date(a.roleUpdatedAt ?? 0).getTime();
    });
    return list;
  }, [players, query, factionFilter, sort]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un matricule, un nom, un grade…"
          className="min-w-[240px] flex-1 rounded border border-metal/50 bg-black/40 px-3 py-2 font-mono text-sm text-white outline-none placeholder:text-gray-600 focus:border-redlake"
        />
        {factions.length > 1 && (
          <select
            value={factionFilter ?? ""}
            onChange={(e) => setFactionFilter(e.target.value || null)}
            className="rounded border border-metal/50 bg-black/40 px-3 py-2 font-mono text-xs uppercase tracking-wider text-gray-400 outline-none focus:border-redlake"
          >
            <option value="">Toutes les factions</option>
            {factions.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        )}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
          className="rounded border border-metal/50 bg-black/40 px-3 py-2 font-mono text-xs uppercase tracking-wider text-gray-400 outline-none focus:border-redlake"
        >
          {(Object.entries(SORT_LABELS) as [SortMode, string][]).map(([value, label]) => (
            <option key={value} value={value}>
              Trier : {label}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <p className="border-y border-line py-8 text-center text-gray-400">Aucun dossier ne correspond à ce filtre.</p>
      ) : (
        <table className="w-full border-collapse text-left text-[15px]">
          <thead className="sticky top-16 z-10 bg-[#07090c]">
            <tr className="border-b border-line-strong font-mono text-xs text-gray-500">
              <th className="py-2 pr-4 font-normal">Matricule / nom</th>
              <th className="py-2 pr-4 font-normal">Grade</th>
              <th className="hidden py-2 pr-4 font-normal md:table-cell">Organisation</th>
              <th className="hidden py-2 text-right font-normal sm:table-cell">Réputation</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((player) => {
              const name = [player.rpFirstName, player.rpLastName].filter(Boolean).join(" ") || "Sans nom";
              const foundation = isFoundationFaction(player.faction) && player.matricule;
              return (
                <tr key={player.id} className="border-b border-line odd:bg-white/[0.02] hover:bg-white/[0.05]">
                  <td className="py-2.5 pr-4">
                    <Link href={`/joueurs/${encodeURIComponent(identifierOf(player))}`} className="group block">
                      {foundation ? (
                        <>
                          <span className="font-mono font-medium tracking-wide text-gray-100 group-hover:text-white">
                            {player.matricule}
                          </span>
                          <span className="ml-3 text-sm text-gray-500">{name}</span>
                        </>
                      ) : (
                        <span className="font-medium text-gray-100 group-hover:text-white">{name}</span>
                      )}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4 text-gray-300">{player.gradeTitre ?? player.grade}</td>
                  <td className="hidden py-2.5 pr-4 text-gray-400 md:table-cell">
                    {player.faction}
                    {player.teamName && <span className="text-gray-500"> · {player.teamName}</span>}
                  </td>
                  <td className="hidden py-2.5 text-right font-mono tabular-nums text-gray-400 sm:table-cell">
                    {player.reputation} / 100
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
