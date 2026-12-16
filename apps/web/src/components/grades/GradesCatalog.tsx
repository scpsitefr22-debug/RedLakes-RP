"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { BRANCH_LABELS, BRANCH_ORDER, type ApiGrade } from "@/lib/grade-labels";

export function GradesCatalog({ grades }: { grades: ApiGrade[] }) {
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState<string>("all");

  const branches = useMemo(() => {
    const present = new Set(grades.map((g) => g.branch));
    return BRANCH_ORDER.filter((b) => present.has(b));
  }, [grades]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grades.filter((g) => {
      if (branch !== "all" && g.branch !== branch) return false;
      if (q && !g.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [grades, search, branch]);

  const grouped = useMemo(() => {
    const map = new Map<string, ApiGrade[]>();
    for (const g of filtered) {
      const list = map.get(g.branch) ?? [];
      list.push(g);
      map.set(g.branch, list);
    }
    return map;
  }, [filtered]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un grade..."
            className="w-full border border-line bg-black/40 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-gray-400"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setBranch("all")}
            className={`border px-3 py-1.5 text-sm transition-colors ${
              branch === "all"
                ? "border-white/60 bg-white/10 text-white"
                : "border-metal text-gray-500 hover:border-redlake/40"
            }`}
          >
            Tous ({grades.length})
          </button>
          {branches.map((b) => (
            <button
              type="button"
              key={b}
              onClick={() => setBranch(b)}
              className={`border px-3 py-1.5 text-sm transition-colors ${
                branch === b
                  ? "border-white/60 bg-white/10 text-white"
                  : "border-metal text-gray-500 hover:border-redlake/40"
              }`}
            >
              {BRANCH_LABELS[b] ?? b}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border-y border-line py-8 text-center text-gray-400">
          <p>Aucun grade ne correspond à cette recherche.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {BRANCH_ORDER.filter((b) => grouped.has(b)).map((b) => (
            <section key={b}>
              <h2 className="mb-1 flex items-baseline gap-2 font-sans text-lg font-semibold tracking-normal text-gray-100">
                {BRANCH_LABELS[b] ?? b}
                <span className="font-mono text-xs font-normal text-gray-500">{grouped.get(b)!.length} grades</span>
              </h2>
              <table className="w-full border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line-strong font-mono text-xs text-gray-500">
                    <th className="py-2 pr-4 font-normal">Grade</th>
                    <th className="hidden py-2 pr-4 font-normal sm:table-cell">Département</th>
                    <th className="py-2 pr-4 text-right font-normal">Paie / sem.</th>
                    <th className="hidden py-2 text-right font-normal md:table-cell">Quota</th>
                  </tr>
                </thead>
                <tbody>
                  {grouped.get(b)!.map((grade) => (
                    <tr key={grade.id} className="border-b border-line odd:bg-white/[0.02] hover:bg-white/[0.05]">
                      <td className="py-2.5 pr-4">
                        <Link href={`/grades/${grade.slug}`} className="font-medium text-gray-100 hover:text-white hover:underline">
                          {grade.name}
                        </Link>
                      </td>
                      <td className="hidden py-2.5 pr-4 text-gray-400 sm:table-cell">{grade.departmentRef?.name ?? "—"}</td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-gray-300">
                        {grade.pay != null ? `${grade.pay.toLocaleString("fr-FR")} $` : "—"}
                      </td>
                      <td className="hidden py-2.5 text-right font-mono tabular-nums text-gray-400 md:table-cell">{grade.quota ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
