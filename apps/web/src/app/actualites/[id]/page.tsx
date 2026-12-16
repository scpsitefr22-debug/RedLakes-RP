import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabels } from "@/data/news";
import { formatDate } from "@/lib/utils";
import { API_URL } from "@/lib/api";
import { EditableText } from "@/components/staff/EditableText";

interface Props {
  params: Promise<{ id: string }>;
}

interface ApiNewsArticleDetail {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
}

async function getNewsArticle(slug: string): Promise<ApiNewsArticleDetail | null> {
  try {
    const res = await fetch(`${API_URL}/news/${slug}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getLatestNews(): Promise<ApiNewsArticleDetail[]> {
  try {
    const res = await fetch(`${API_URL}/news`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const article = await getNewsArticle(id);
  return { title: article?.title ?? "Actualité introuvable" };
}

export default async function ActualiteDetailPage({ params }: Props) {
  const { id } = await params;
  const [article, latest] = await Promise.all([getNewsArticle(id), getLatestNews()]);
  if (!article) notFound();

  const others = latest
    .filter((a) => a.id !== article.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <p className="border-b border-line pb-3 font-mono text-xs text-gray-500">
        <Link href="/actualites" className="hover:text-white">
          Actualités
        </Link>{" "}
        / {categoryLabels[article.category as keyof typeof categoryLabels] ?? article.category}
      </p>

      <article className="mt-10 flex flex-col gap-12 lg:flex-row lg:gap-16">
        <div className="min-w-0 flex-1">
          <time className="font-mono text-sm text-gray-400" dateTime={article.date}>
            {formatDate(article.date)}
          </time>
          <EditableText
            as="h1"
            className="mt-3 font-display text-5xl font-bold leading-[1] text-[#ece8de] sm:text-6xl"
            value={article.title}
            endpoint={`/news/${article.id}`}
            field="title"
          />
          <EditableText
            value={article.excerpt}
            endpoint={`/news/${article.id}`}
            field="excerpt"
            multiline
            markdown
            className="prose-redlake mt-8 max-w-[65ch] font-serif text-[1.15rem] leading-[1.8] text-[#d6d2c8]"
          />
        </div>

        {others.length > 0 && (
          <aside className="lg:w-72 lg:shrink-0">
            <h2 className="border-t border-line-strong pt-3 font-mono text-xs font-normal tracking-normal text-gray-300">
              Autres actualités
            </h2>
            <ul>
              {others.map((o) => (
                <li key={o.id} className="border-b border-line">
                  <Link href={`/actualites/${o.slug ?? o.id}`} className="group block py-3">
                    <time className="font-mono text-xs text-gray-500" dateTime={o.date}>
                      {formatDate(o.date)}
                    </time>
                    <p className="mt-0.5 text-[15px] font-medium text-gray-200 group-hover:text-white">{o.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
    </div>
  );
}
