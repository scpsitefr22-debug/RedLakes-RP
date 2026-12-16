import Link from "next/link";
import { getFactionTheme } from "@/lib/faction-themes";
import type { ApiFaction } from "@/lib/faction-api";
import { FactionThemeScope } from "@/components/factions/FactionThemeScope";

interface Props {
  faction: ApiFaction;
  gradeCount: number;
}

/**
 * La Fondation en tête du registre /factions : c'est le cœur du serveur
 * (le Site-12). Les chiffres viennent tous de la base.
 */
export function FeaturedFaction({ faction, gradeCount }: Props) {
  const theme = getFactionTheme(faction.slug);
  const rows = [
    { value: gradeCount, label: "Grades au Site-12" },
    { value: faction.departments.length, label: "Départements" },
    { value: faction.memberCount, label: "Membres actifs" },
  ].filter((row) => row.value > 0);

  return (
    <FactionThemeScope theme={theme} as="section" className="border-b border-line">
      <div className="flex flex-col gap-6 py-12 md:flex-row md:gap-12">
        <div className="shrink-0 font-mono text-[13px] leading-relaxed text-gray-500 md:w-48">
          <p>§ 1</p>
          <p className="text-gray-200">Le Site-12</p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-8 lg:flex-row lg:gap-12">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-4xl font-bold text-[#ece8de]">{faction.name}</h2>
            {faction.tagline && <p className="mt-2 font-serif text-lg italic text-gray-300">{faction.tagline}</p>}
            {faction.description && (
              <p className="mt-4 max-w-[62ch] font-serif text-[1.05rem] leading-[1.75] text-[#d6d2c8]">
                {faction.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/factions/${faction.slug}`}
                className="bg-[#c4322b] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#d63b33]"
              >
                Voir la Fondation
              </Link>
              <Link
                href="/departements/site-12"
                className="border border-line-strong px-5 py-3 text-[15px] font-medium text-gray-200 transition-colors hover:border-gray-400 hover:text-white"
              >
                Organigramme du Site-12
              </Link>
            </div>
          </div>
          {rows.length > 0 && (
            <dl className="font-mono text-sm lg:w-64">
              {rows.map((row) => (
                <div key={row.label} className="flex justify-between gap-6 border-b border-line py-2.5">
                  <dt className="font-sans text-gray-400">{row.label}</dt>
                  <dd className="text-gray-100">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </FactionThemeScope>
  );
}
