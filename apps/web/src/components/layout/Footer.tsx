import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { siteConfig } from "@/config/site";

const COLUMNS = [
  {
    title: "Encyclopédie",
    links: [
      { label: "Registre des anomalies", href: "/wiki" },
      { label: "Archives historiques", href: "/lore" },
      { label: "Chronologie", href: "/chronologie" },
    ],
  },
  {
    title: "Organisations",
    links: [
      { label: "Fondation SCP", href: "/factions/fondation" },
      { label: "A.E.G.I.S.", href: "/factions/aegis" },
      { label: "Départements", href: "/departements" },
      { label: "Grille des grades", href: "/grades" },
    ],
  },
  {
    title: "Hors RP",
    links: [
      { label: "Nous rejoindre", href: "/rejoindre" },
      { label: "Mon compte", href: "/dashboard#hors-rp" },
      { label: "Candidatures staff", href: "/candidatures" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-[#05070a]">
      <div className="mx-auto max-w-[1440px] px-6 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="mb-4 font-display text-2xl font-bold tracking-[0.06em] text-[#ece8de]">REDLAKES RP</p>
            <p className="max-w-sm text-sm leading-relaxed text-gray-400">
              Serveur Minecraft Java de jeu de rôle SCP. Le Site-12, sous une base militaire de
              RedLakes. Univers SCP sous licence CC BY-SA 3.0.
            </p>
            {siteConfig.discordInvite && (
              <a
                href={siteConfig.discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 border border-line-strong px-4 py-2 text-sm text-gray-200 transition-colors hover:border-gray-400 hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
                {siteConfig.discordLabel}
              </a>
            )}
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="mb-4 font-mono text-xs text-gray-500">{col.title}</h4>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-gray-400 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-xs text-gray-600">© 2026 REDLAKES RP</p>
          <p className="font-mono text-xs text-gray-600">Réf. S12-PUB</p>
        </div>
      </div>
    </footer>
  );
}
