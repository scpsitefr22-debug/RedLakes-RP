"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Menu,
  X,
  Search,
  ChevronDown,
  User,
  MessageCircle,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { GlobalSearch } from "./GlobalSearch";
import { HeaderAuth } from "./HeaderAuth";
import { usePlayerSession } from "@/hooks/usePlayerSession";

const STAFF_ROLES = new Set(["STAFF", "ADMIN"]);

interface NavChild {
  label: string;
  href: string;
  staffOnly?: boolean;
}

interface NavItem {
  label: string;
  href: string;
  children?: NavChild[];
}

// Tout le menu parle le langage du Site-12 ; ce qui relève du joueur
// (compte, candidatures staff, outils d'administration) est regroupé sous « Hors RP ».
const navItems: NavItem[] = [
  {
    label: "Encyclopédie",
    href: "/wiki",
    children: [
      { label: "Registre des anomalies", href: "/wiki" },
      { label: "Archives historiques", href: "/lore" },
      { label: "Dossiers biographiques", href: "/personnages" },
      { label: "Rapports d'événements", href: "/evenements" },
      { label: "Chronologie", href: "/chronologie" },
      { label: "Archives photographiques", href: "/galerie" },
    ],
  },
  {
    label: "Organisations",
    href: "/factions",
    children: [
      { label: "Organisations", href: "/factions" },
      { label: "Départements", href: "/departements" },
      { label: "Organigramme du Site-12", href: "/departements/site-12" },
      { label: "Grille des grades", href: "/grades" },
    ],
  },
  { label: "Bulletin", href: "/actualites" },
  { label: "Transmissions", href: "/transmissions" },
  {
    label: "Réseau interne",
    href: "/intranet",
    children: [
      { label: "Intranet du Site-12", href: "/intranet" },
      { label: "Registre du personnel", href: "/joueurs" },
      { label: "Archives classifiées", href: "/archives" },
      { label: "Documents classifiés", href: "/documents" },
      { label: "Rapports d'incident", href: "/rapports-incidents" },
    ],
  },
  {
    label: "Hors RP",
    href: "/candidatures",
    children: [
      { label: "Nous rejoindre", href: "/rejoindre" },
      { label: "Mon compte", href: "/dashboard#hors-rp" },
      { label: "Candidatures staff", href: "/candidatures" },
      { label: "Administration", href: "/staff", staffOnly: true },
      { label: "Lore (édition)", href: "/lore/cms", staffOnly: true },
      { label: "Grades", href: "/staff/grades", staffOnly: true },
      { label: "Rapports", href: "/staff/rapports-incidents", staffOnly: true },
      { label: "Factions", href: "/staff/factions", staffOnly: true },
      { label: "Départements", href: "/staff/departements", staffOnly: true },
      { label: "Équipes", href: "/staff/teams", staffOnly: true },
      { label: "Accès et rôles", href: "/staff/acces", staffOnly: true },
      { label: "Joueurs", href: "/staff/joueurs", staffOnly: true },
      { label: "Wiki SCP", href: "/staff/scp", staffOnly: true },
      { label: "Personnages", href: "/staff/personnages", staffOnly: true },
      { label: "Événements", href: "/staff/evenements", staffOnly: true },
      { label: "Actualités", href: "/staff/actualites", staffOnly: true },
      { label: "Carte (vue)", href: "/staff/carte/vue", staffOnly: true },
      { label: "Carte (édition)", href: "/staff/carte", staffOnly: true },
      { label: "Documents", href: "/staff/documents", staffOnly: true },
    ],
  },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const session = usePlayerSession();
  const pathname = usePathname() ?? "/";
  const isStaff = STAFF_ROLES.has(session.role ?? "");
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isActive = (item: NavItem) => matches(item.href) || Boolean(item.children?.some((c) => matches(c.href)));

  const visibleNavItems = navItems.map((item) => ({
    ...item,
    children: item.children?.filter((child) => !child.staffOnly || isStaff),
  }));

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-[#07090c]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="REDLAKES RP — accueil">
            <span className="font-display text-2xl font-bold tracking-[0.06em] text-[#ece8de]">REDLAKES</span>
          </Link>

          <nav className="hidden items-center lg:flex" aria-label="Navigation principale">
            {visibleNavItems.map((item) => {
              const active = isActive(item);
              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => item.children && setOpenDropdown(item.label)}
                  onMouseLeave={() => setOpenDropdown(null)}
                  onFocus={() => item.children && setOpenDropdown(item.label)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setOpenDropdown(null);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setOpenDropdown(null);
                  }}
                >
                  <Link
                    href={item.href}
                    className={`relative flex h-16 items-center gap-1 px-2 text-[14px] font-medium transition-colors xl:px-3 hover:text-white focus-visible:text-white ${
                      active ? "text-white" : "text-gray-400"
                    }`}
                    aria-haspopup={item.children ? true : undefined}
                    aria-expanded={item.children ? openDropdown === item.label : undefined}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                    {item.children && <ChevronDown className="h-3.5 w-3.5 opacity-70" />}
                    <span
                      className={`absolute inset-x-2 bottom-0 h-px bg-gray-200 xl:inset-x-3 transition-transform duration-200 ${
                        active ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </Link>
                  {item.children && openDropdown === item.label && (
                    <div className="absolute left-0 top-full min-w-[240px] border border-line-strong bg-[#0c1016] py-2">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 border border-line px-2.5 text-gray-400 transition-colors hover:border-line-strong hover:text-white"
              aria-label="Rechercher"
            >
              <Search className="h-4 w-4" />
              <span className="hidden text-[13px] 2xl:inline">Rechercher</span>
            </button>
            <HeaderAuth />
            <Link
              href="/connexion"
              className="flex h-9 w-9 items-center justify-center border border-line text-gray-400 sm:hidden"
              aria-label="Connexion"
            >
              <User className="h-4 w-4" />
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-9 w-9 items-center justify-center border border-line text-gray-300 lg:hidden"
              aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="border-t border-line bg-[#07090c] px-4 py-4 lg:hidden" aria-label="Navigation mobile">
            {visibleNavItems.map((item) => (
              <div key={item.label} className="mb-3">
                <Link
                  href={item.href}
                  className="block py-2 text-base font-semibold text-white"
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
                {item.children?.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    className="block border-l border-line py-1.5 pl-4 text-sm text-gray-400"
                    onClick={() => setMobileOpen(false)}
                  >
                    {child.label}
                  </Link>
                ))}
              </div>
            ))}
            {siteConfig.discordInvite && (
              <a
                href={siteConfig.discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex items-center gap-2 py-2 font-medium text-[#aab1ff]"
                onClick={() => setMobileOpen(false)}
              >
                <MessageCircle className="h-4 w-4" />
                Discord
              </a>
            )}
          </nav>
        )}
      </header>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
