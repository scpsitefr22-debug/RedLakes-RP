"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { LedFaction } from "@/lib/faction-management";

/**
 * Lien vers « Ma faction », affiché seulement pour un chef, un adjoint ou
 * l'administration. Rien pour les autres comptes.
 */
export function ManageFactionLink({ className }: { className?: string }) {
  const [factions, setFactions] = useState<LedFaction[]>([]);

  useEffect(() => {
    apiFetch<LedFaction[]>("/faction-management/mine")
      .then(setFactions)
      .catch(() => setFactions([]));
  }, []);

  if (!factions.length) return null;
  const leads = factions.some((f) => f.role === "CHEF" || f.role === "ADJOINT");

  return (
    <Link
      href="/ma-faction"
      className={
        className ??
        "font-display inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-white transition-colors hover:text-redlake-glow"
      }
    >
      <Crown className="h-4 w-4 text-redlake-glow" />
      {leads ? "Gérer ma faction →" : "Gérer les factions →"}
    </Link>
  );
}
