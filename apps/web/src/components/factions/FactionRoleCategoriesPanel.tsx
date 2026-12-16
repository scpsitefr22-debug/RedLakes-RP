"use client";

import { useState } from "react";
import { type FactionRoleCategory, type FactionRoleEntry } from "@/data/faction-role-catalog";
import { CLEARANCE_LABELS } from "@/lib/clearance";
import { missionsHeading } from "@/lib/grade-labels";

interface Props {
  /** Construites côté serveur, avec les valeurs en base (grille des accès) pour la Fondation. */
  categories: FactionRoleCategory[];
  /** Couleur d'accent de la faction (thème API) — repli sur la couleur de catégorie si absente. */
  accentColor?: string;
}

export function FactionRoleCategoriesPanel({ categories }: Props) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");

  if (!categories.length) {
    return (
      <p className="text-sm text-gray-500">
        Catalogue de rôles en cours de rédaction pour cette faction.
      </p>
    );
  }

  const active = categories.find((c) => c.id === activeId) ?? categories[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveId(cat.id)}
            aria-pressed={active.id === cat.id}
            className={`border px-3 py-1.5 text-sm transition-colors ${
              active.id === cat.id
                ? "border-gray-300 text-white"
                : "border-line text-gray-400 hover:border-line-strong hover:text-white"
            }`}
          >
            {cat.label}
            <span className="ml-1 text-gray-600">({cat.roles.length})</span>
          </button>
        ))}
      </div>

      <p className="text-sm text-gray-500">{active.summary}</p>

      <ul className="border-t border-line-strong">
        {active.roles.map((role) => (
          <RoleCard key={role.name} role={role} />
        ))}
      </ul>
    </div>
  );
}

function RoleCard({ role }: { role: FactionRoleEntry }) {
  const terms: string[] = [];
  if (role.clearance != null) terms.push(CLEARANCE_LABELS[role.clearance]);
  if (role.pay != null)
    terms.push(
      role.rhythm === "active"
        ? `Prime ${role.pay.toLocaleString("fr-FR")} $ / activation`
        : `${role.pay.toLocaleString("fr-FR")} $ / semaine`,
    );
  if (role.quota != null) terms.push(`Quota ${role.quota}`);
  if (role.rhythm === "permanent") terms.push("Plein temps");
  if (role.rhythm === "active") terms.push("Vie en ville, payé par son métier");

  return (
    <li className="flex flex-col gap-3 border-b border-line py-5 md:flex-row md:gap-10">
      <div className="min-w-0 flex-1">
        <h3 className="font-sans text-base font-semibold tracking-normal text-gray-100">{role.name}</h3>
        <p className="mt-1 text-[15px] text-gray-400">{role.description}</p>
        {role.missions && role.missions.length > 0 && (
          <div className="mt-3">
            <p className="font-mono text-xs text-gray-500">{missionsHeading(role.missions)}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-gray-400 marker:text-gray-600">
              {role.missions.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
        {role.siteAccess && role.siteAccess.length > 0 && (
          <p className="mt-3 text-sm text-gray-500">
            <span className="font-mono text-xs">Accès site : </span>
            {role.siteAccess.join(", ")}
          </p>
        )}
      </div>
      {terms.length > 0 && (
        <ul className="shrink-0 space-y-1 font-mono text-[13px] text-gray-300 md:w-60 md:text-right">
          {terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </li>
  );
}
