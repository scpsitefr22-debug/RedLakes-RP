"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { classHex, type SCPClass } from "@/data/scp";
import { cn } from "@/lib/utils";

interface ApiScpObject {
  id: string;
  slug: string;
  number: string;
  name: string;
  class: SCPClass;
  threatLevel: number;
  description: string;
  personnelAssigned: number | null;
}

const CLASSES: SCPClass[] = ["Safe", "Euclid", "Keter", "Thaumiel", "Apollyon"];

type SortMode = "number" | "threat-desc" | "threat-asc";

const SORT_LABELS: Record<SortMode, string> = {
  number: "N° d'objet",
  "threat-desc": "Menace décroissante",
  "threat-asc": "Menace croissante",
};

/** Texte brut d'une description (sans balisage markdown). */
function plain(text: string) {
  return text.replace(/[#*_>`[\]]/g, "").replace(/\s+/g, " ").trim();
}

export function WikiCatalog({ scpObjects }: { scpObjects: ApiScpObject[] }) {
  const [activeClass, setActiveClass] = useState<SCPClass | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("number");

  const counts = useMemo(() => {
    const map = new Map<SCPClass, number>();
    for (const scp of scpObjects) map.set(scp.class, (map.get(scp.class) ?? 0) + 1);
    return map;
  }, [scpObjects]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = activeClass ? scpObjects.filter((scp) => scp.class === activeClass) : scpObjects;
    if (q) {
      list = list.filter(
        (scp) =>
          scp.number.toLowerCase().includes(q) ||
          scp.name.toLowerCase().includes(q) ||
          scp.description.toLowerCase().includes(q),
      );
    }
    return [...list].sort((a, b) => {
      if (sort === "threat-desc") return b.threatLevel - a.threatLevel;
      if (sort === "threat-asc") return a.threatLevel - b.threatLevel;
      return a.number.localeCompare(b.number, "fr", { numeric: true });
    });
  }, [scpObjects, activeClass, query, sort]);

  const chip = (active: boolean) =>
    cn(
      "flex items-center gap-2 border px-3 py-1.5 text-sm transition-colors",
      active ? "border-white/60 bg-white/10 text-white" : "border-line text-gray-400 hover:border-line-strong hover:text-white",
    );

  return (
    <>
      <div className="mb-6 space-y-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer par numéro, nom ou description…"
              aria-label="Filtrer les dossiers"
              className="w-full border border-line bg-black/40 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-gray-400"
            />
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Trier les dossiers"
            className="border border-line bg-black/40 px-3 py-2.5 text-sm text-gray-200 outline-none focus:border-gray-400"
          >
            {(Object.entries(SORT_LABELS) as [SortMode, string][]).map(([value, label]) => (
              <option key={value} value={value}>
                Trier : {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Classe d'objet">
          <button type="button" onClick={() => setActiveClass(null)} aria-pressed={activeClass === null} className={chip(activeClass === null)}>
            Toutes <span className="tabular-nums text-gray-500">{scpObjects.length}</span>
          </button>
          {CLASSES.filter((c) => (counts.get(c) ?? 0) > 0).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveClass(activeClass === c ? null : c)}
              aria-pressed={activeClass === c}
              className={chip(activeClass === c)}
            >
              {c} <span className="tabular-nums text-gray-500">{counts.get(c)}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="border-y border-line py-8 text-center text-gray-400">
          {query.trim() ? "Aucun objet ne correspond à ce filtre." : "Aucun objet dans cette classe pour le moment."}
        </p>
      ) : (
        <div>
          <table className="w-full border-collapse text-[15px]">
            <thead className="sticky top-16 z-10 bg-background">
              <tr className="border-y border-line-strong text-left font-mono text-xs text-gray-500">
                <th className="px-3 py-2.5 font-medium">Objet</th>
                <th className="px-3 py-2.5 font-medium">Désignation</th>
                <th className="px-3 py-2.5 font-medium">Classe</th>
                <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Menace</th>
                <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Personnel</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((scp, i) => (
                <tr key={scp.id} className={cn("border-b border-line align-top", i % 2 && "bg-white/[0.02]")}>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-gray-300">{scp.number}</td>
                  <td className="px-3 py-3">
                    <Link href={`/wiki/${scp.slug}`} className="font-medium text-gray-100 hover:text-white hover:underline">
                      {scp.name}
                    </Link>
                    <p className="mt-0.5 hidden max-w-[70ch] truncate text-sm text-gray-500 lg:block">{plain(scp.description)}</p>
                  </td>
                  <td className="px-3 py-3" style={{ color: classHex[scp.class] ?? "#cdd4dd" }}>
                    {scp.class}
                  </td>
                  <td className="hidden whitespace-nowrap px-3 py-3 font-mono text-gray-400 sm:table-cell">
                    {scp.threatLevel} / 5
                  </td>
                  <td className="hidden whitespace-nowrap px-3 py-3 text-right font-mono text-gray-400 md:table-cell">
                    {scp.personnelAssigned ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
