import Link from "next/link";
import { getTransmissions, foundationTimestamp } from "@/lib/transmissions";
import { DocSection } from "@/components/home/DocSection";

/**
 * Aperçu du flux Discord → Site sur la page d'accueil, présenté comme un
 * registre horodaté. Rendu uniquement s'il existe des transmissions
 * accessibles (sinon invisible, pour éviter toute section vide).
 */
export async function TransmissionsPreview() {
  const all = await getTransmissions(20);
  // On ne montre en aperçu public que les transmissions de faible habilitation.
  const items = all.filter((t) => t.clearance <= 2).slice(0, 5);
  if (items.length === 0) return null;

  return (
    <DocSection num={4} label="Transmissions" action={{ label: "Le flux complet", href: "/transmissions" }}>
      <ol className="border-t border-line-strong">
        {items.map((t) => (
          <li key={t.id} className="border-b border-line">
            <Link href="/transmissions" className="group flex flex-col gap-1 py-3.5 sm:flex-row sm:gap-6">
              <span className="shrink-0 font-mono text-[13px] text-gray-500 sm:w-44">
                {foundationTimestamp(t.occurredAt)}
              </span>
              <span className="min-w-0 text-[15px] text-gray-300 group-hover:text-white">
                <span className="font-medium text-gray-100">{t.title}.</span> {t.excerpt ?? t.body.slice(0, 140)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </DocSection>
  );
}
