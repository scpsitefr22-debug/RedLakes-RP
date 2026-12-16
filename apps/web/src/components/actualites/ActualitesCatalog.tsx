"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { categoryLabels } from "@/data/news";
import { cn, formatDate } from "@/lib/utils";

interface ApiNewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
  featured?: boolean;
}

/**
 * "mise-a-jour" = vraie annonce site/serveur (HRP) ; scp/evenement/lore =
 * actu in-universe (RP) — voir docs/RP-HRP-MATRIX.md. Categorie inconnue
 * (pas dans categoryLabels) traitee par defaut comme RP, la plupart du
 * contenu du site l'etant.
 */
const HRP_CATEGORIES = new Set(["mise-a-jour"]);

export function ActualitesCatalog({ newsArticles }: { newsArticles: ApiNewsArticle[] }) {
  const [scope, setScope] = useState<"rp" | "hrp" | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const byScope = useMemo(
    () => newsArticles.filter((a) => !scope || (HRP_CATEGORIES.has(a.category) ? "hrp" : "rp") === scope),
    [newsArticles, scope],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of byScope) map.set(a.category, (map.get(a.category) ?? 0) + 1);
    return map;
  }, [byScope]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return byScope
      .filter((a) => (activeCategory ? a.category === activeCategory : true))
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [byScope, activeCategory, query]);

  const categories = [...counts.keys()];
  const rpCount = newsArticles.filter((a) => !HRP_CATEGORIES.has(a.category)).length;
  const hrpCount = newsArticles.length - rpCount;
  const filtering = Boolean(activeCategory || query.trim());
  // À la une : l'article le plus récent marqué « à la une », sinon le plus récent.
  const lead = filtering ? null : (visible.find((a) => a.featured) ?? visible[0] ?? null);
  const rest = lead ? visible.filter((a) => a.id !== lead.id) : visible;

  const tab = (active: boolean) =>
    cn(
      "border-b px-3 py-2 text-sm font-medium transition-colors",
      active ? "border-gray-200 text-white" : "border-transparent text-gray-500 hover:text-gray-200",
    );
  const chip = (active: boolean) =>
    cn(
      "flex items-center gap-2 border px-3 py-1.5 text-sm transition-colors",
      active ? "border-white/60 bg-white/10 text-white" : "border-line text-gray-400 hover:border-line-strong hover:text-white",
    );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line">
        <div className="flex flex-wrap" role="tablist" aria-label="Type d'actualité">
          {(
            [
              { key: null, label: "Tout", count: newsArticles.length },
              { key: "rp" as const, label: "Actualités RP", count: rpCount },
              { key: "hrp" as const, label: "Annonces du site", count: hrpCount },
            ]
          ).map((opt) => (
            <button
              key={opt.label}
              type="button"
              role="tab"
              aria-selected={scope === opt.key}
              onClick={() => {
                setScope(opt.key);
                setActiveCategory(null);
              }}
              className={tab(scope === opt.key)}
            >
              {opt.label} <span className="ml-1 tabular-nums text-gray-500">{opt.count}</span>
            </button>
          ))}
        </div>
        <label className="relative mb-2 block w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un article…"
            aria-label="Rechercher un article"
            className="w-full border border-line bg-black/40 py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-gray-400"
          />
        </label>
      </div>

      <div className="mb-8 flex flex-wrap gap-2" aria-label="Catégorie">
        <button type="button" onClick={() => setActiveCategory(null)} aria-pressed={activeCategory === null} className={chip(activeCategory === null)}>
          Toutes <span className="tabular-nums text-gray-500">{byScope.length}</span>
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActiveCategory(activeCategory === c ? null : c)}
            aria-pressed={activeCategory === c}
            className={chip(activeCategory === c)}
          >
            {categoryLabels[c as keyof typeof categoryLabels] ?? c}
            <span className="tabular-nums text-gray-500">{counts.get(c)}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="border-y border-line py-8 text-center text-gray-400">
          {newsArticles.length === 0 ? "Aucun article disponible pour le moment." : "Aucun article ne correspond à ce filtre."}
        </p>
      ) : (
        <div>
          {lead && (
            <Link href={`/actualites/${lead.slug}`} className="group block border-y border-line-strong py-8">
              <p className="font-mono text-xs text-gray-500">
                À la une · <time dateTime={lead.date}>{formatDate(lead.date)}</time> ·{" "}
                {categoryLabels[lead.category as keyof typeof categoryLabels] ?? lead.category}
              </p>
              <h2 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1] text-[#ece8de] group-hover:text-white sm:text-5xl">
                {lead.title}
              </h2>
              <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-[#d6d2c8]">{lead.excerpt}</p>
            </Link>
          )}

          {rest.length > 0 && (
            <ul>
              {rest.map((article) => (
                <li key={article.id} className="border-b border-line">
                  <Link
                    href={`/actualites/${article.slug}`}
                    className="group flex flex-col gap-1 py-5 sm:flex-row sm:gap-8"
                  >
                    <p className="shrink-0 font-mono text-xs leading-6 text-gray-500 sm:w-44">
                      <time dateTime={article.date}>{formatDate(article.date)}</time>
                      <br className="hidden sm:block" />
                      <span className="sm:hidden"> · </span>
                      {categoryLabels[article.category as keyof typeof categoryLabels] ?? article.category}
                    </p>
                    <div className="min-w-0">
                      <h2 className="font-sans text-lg font-semibold tracking-normal text-gray-100 group-hover:text-white">
                        {article.title}
                      </h2>
                      <p className="mt-1 max-w-[70ch] text-[15px] leading-relaxed text-gray-400">{article.excerpt}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
