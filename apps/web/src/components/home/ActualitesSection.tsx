import Link from "next/link";
import { API_URL } from "@/lib/api";
import { categoryLabels } from "@/data/news";
import { formatDate } from "@/lib/utils";
import { DocSection } from "@/components/home/DocSection";

interface ApiNewsArticle {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
  slug: string;
}

/** Les dernières actualités du serveur, en liste datée (pas de cartes). */
export async function ActualitesSection() {
  let articles: ApiNewsArticle[] = [];
  try {
    const res = await fetch(`${API_URL}/news`, { cache: "no-store" });
    if (res.ok) articles = (await res.json()) as ApiNewsArticle[];
  } catch {
    /* API indisponible : la section ne s'affiche pas */
  }
  const items = [...articles].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 4);
  if (items.length === 0) return null;

  return (
    <DocSection num={5} label="Actualités" action={{ label: "Toutes les actualités", href: "/actualites" }}>
      <ul className="border-t border-line-strong">
        {items.map((a) => (
          <li key={a.id} className="border-b border-line">
            <Link href={`/actualites/${a.slug}`} className="group block py-4">
              <p className="font-mono text-xs text-gray-500">
                {formatDate(a.date)} · {categoryLabels[a.category as keyof typeof categoryLabels] ?? a.category}
              </p>
              <p className="mt-1 text-lg font-medium text-gray-100 group-hover:text-white">{a.title}</p>
              <p className="mt-1 max-w-[70ch] text-[15px] text-gray-400">{a.excerpt}</p>
            </Link>
          </li>
        ))}
      </ul>
    </DocSection>
  );
}
