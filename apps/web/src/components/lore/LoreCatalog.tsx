"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loreCategories } from "@/data/lore";
import { ClearanceBanner } from "@/components/clearance/ClearanceBanner";
import { getMergedLoreArticles, type LoreArticleView } from "@/lib/lore-feed";

export function LoreCatalog() {
  const [articles, setArticles] = useState<LoreArticleView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setArticles(await getMergedLoreArticles());
      setLoading(false);
    })();
  }, []);

  const featured = articles.filter((s) => s.featured);
  const categories = [...new Set(articles.map((a) => a.category))];

  return (
    <>
      <ClearanceBanner />
      {loading ? (
        <p className="text-gray-400">Chargement de l&apos;encyclopédie…</p>
      ) : (
        <div className="space-y-12">
          {featured.length > 0 && (
            <section>
              <h2 className="mb-3 font-mono text-xs font-normal tracking-normal text-gray-400">À lire en premier</h2>
              <ul className="border-t border-line-strong">
                {featured.map((section) => (
                  <li key={section.slug} className="border-b border-line">
                    <Link href={`/lore/${section.slug}`} className="group flex flex-col gap-1 py-5 sm:flex-row sm:gap-8">
                      <p className="shrink-0 font-mono text-xs leading-7 text-gray-500 sm:w-44">{section.categoryLabel}</p>
                      <div className="min-w-0">
                        <h3 className="font-display text-3xl font-bold leading-none text-[#ece8de] group-hover:text-white">{section.title}</h3>
                        <p className="mt-2 max-w-[65ch] font-serif text-[1.05rem] leading-relaxed text-[#d6d2c8]">{section.excerpt}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {categories.map((cat) => {
            const sections = articles.filter((s) => s.category === cat);
            const label = loreCategories[cat as keyof typeof loreCategories] ?? cat;
            return (
              <section key={cat}>
                <h2 className="mb-1 flex items-end justify-between gap-3 border-b border-line-strong pb-2 font-sans tracking-normal">
                  <span className="text-lg font-semibold text-gray-100">{label}</span>
                  <span className="font-mono text-xs tabular-nums text-gray-500">
                    {sections.length} article{sections.length > 1 ? "s" : ""}
                  </span>
                </h2>
                <ul className="grid gap-x-8 md:grid-cols-2">
                  {sections.map((section) => (
                    <li key={section.slug} className="border-b border-line/60">
                      <Link href={`/lore/${section.slug}`} className="group flex items-start gap-4 py-4">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-gray-100 transition-colors group-hover:text-white">
                            {section.title}
                          </span>
                          <span className="mt-1 line-clamp-2 block text-sm text-gray-400">{section.excerpt}</span>
                        </span>
                        <span className="text-gray-600 transition-colors group-hover:text-white" aria-hidden>
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
