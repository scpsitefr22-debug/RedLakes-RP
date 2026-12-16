import { getFactions, getLiveGrades, type ApiFaction } from "@/lib/faction-api";
import { gradesForFaction } from "@/lib/faction-stats";
import { FactionCard } from "@/components/factions/FactionCard";
import { FeaturedFaction } from "@/components/factions/FeaturedFaction";

export const metadata = { title: "Factions" };

/**
 * Deux familles, tirées des descriptions mêmes des factions : ce qui vit à
 * la surface de RedLakes, et les organisations qui connaissent les anomalies.
 * Une faction ajoutée plus tard sans famille tombe dans « Autres organisations ».
 */
const GROUPS = [
  {
    title: "La ville",
    subtitle: "La surface de RedLakes : ses institutions, ses habitants et son milieu.",
    slugs: ["civil", "gouvernement", "police", "crime"],
  },
  {
    title: "Le monde caché",
    subtitle: "Les organisations qui savent ce que cache vraiment la base militaire.",
    slugs: ["aegis", "goc", "chaos", "main-serpent"],
  },
];

export default async function FactionsPage() {
  const [factions, grades] = await Promise.all([getFactions(), getLiveGrades()]);
  const slugs = factions.map((f) => f.slug);
  const gradeCount = (faction: ApiFaction) => gradesForFaction(grades, faction.slug, slugs).length;

  const featured = factions.find((f) => f.slug === "fondation");
  const grouped = new Set(GROUPS.flatMap((g) => g.slugs));
  const sections = [
    ...GROUPS.map((group) => ({
      ...group,
      factions: group.slugs
        .map((slug) => factions.find((f) => f.slug === slug))
        .filter((f): f is ApiFaction => Boolean(f)),
    })),
    {
      title: "Autres organisations",
      subtitle: "",
      slugs: [],
      factions: factions.filter((f) => f.slug !== "fondation" && !grouped.has(f.slug)),
    },
  ].filter((section) => section.factions.length > 0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <p className="border-b border-line pb-3 font-mono text-xs text-gray-500">Registre des organisations · RedLakes</p>
      <div className="border-b border-line pb-10 pt-8">
        <h1 className="font-display text-6xl font-bold text-[#ece8de]">Organisations</h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-[#d6d2c8]">
          Les institutions de la ville, la Fondation sous la base militaire, et ceux qui rôdent autour. On rejoint
          une organisation en jeu, jamais par un formulaire.
        </p>
      </div>

      {factions.length === 0 ? (
        <p className="border-b border-line py-8 text-center text-gray-400">
          Registre indisponible pour le moment. Réessayez plus tard.
        </p>
      ) : (
        <>
          {featured && <FeaturedFaction faction={featured} gradeCount={gradeCount(featured)} />}

          {sections.map((section, si) => (
            <section key={section.title} className="flex flex-col gap-6 border-b border-line py-12 md:flex-row md:gap-12">
              <div className="shrink-0 font-mono text-[13px] leading-relaxed text-gray-500 md:w-48">
                <p>§ {si + 2}</p>
                <h2 className="font-mono text-[13px] font-medium tracking-normal text-gray-200">{section.title}</h2>
                {section.subtitle && <p className="mt-2 font-sans text-sm text-gray-500">{section.subtitle}</p>}
              </div>
              <ul className="min-w-0 flex-1 border-t border-line-strong">
                {section.factions.map((faction) => (
                  <FactionCard key={faction.id} faction={faction} gradeCount={gradeCount(faction)} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
