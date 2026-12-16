import Link from "next/link";
import { getFactionTheme } from "@/lib/faction-themes";
import type { ApiFaction } from "@/lib/faction-api";
import { FactionThemeScope } from "@/components/factions/FactionThemeScope";

interface Props {
  faction: ApiFaction;
  /** Nombre de grades de la faction (réglés dans Grades & accès). */
  gradeCount: number;
}

/**
 * Ligne du registre /factions : le nom dans la police propre à la faction,
 * sa devise, et deux chiffres réels. Pas de carte, pas d'icône.
 */
export function FactionCard({ faction, gradeCount }: Props) {
  const theme = getFactionTheme(faction.slug);

  return (
    <FactionThemeScope theme={theme} as="li" className="border-b border-line">
      <Link
        href={`/factions/${faction.slug}`}
        className="group flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:gap-8"
      >
        <span className="faction-heading text-2xl font-semibold text-gray-100 group-hover:text-white sm:w-64 sm:shrink-0">
          {faction.name}
        </span>
        <span className="min-w-0 flex-1 font-serif italic text-gray-400">{faction.tagline}</span>
        <span className="shrink-0 font-mono text-xs text-gray-500">
          {gradeCount > 0 ? `${gradeCount} grade${gradeCount > 1 ? "s" : ""}` : ""}
          {faction.memberCount > 0 ? ` · ${faction.memberCount} membre${faction.memberCount > 1 ? "s" : ""}` : ""}
        </span>
      </Link>
    </FactionThemeScope>
  );
}
