"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface MeResponse {
  authenticated: boolean;
  user?: {
    redlakesUsername?: string | null;
    activeCharacter?: { rpFirstName?: string | null } | null;
  };
}

/**
 * Porte d'entrée du site : seule / est publique (voir middleware.ts).
 * Un compte connecté voit l'accueil directement. Un visiteur voit une page
 * d'accès sobre qui l'envoie vers /connexion. Plus de séquence « terminal »
 * ni de clic « Entrer sur le réseau » : on n'attend plus pour rien.
 */
export function SiteIntro({ children }: { children: React.ReactNode }) {
  const [checking, setChecking] = useState(true);
  const [me, setMe] = useState<MeResponse>({ authenticated: false });

  useEffect(() => {
    let cancelled = false;
    apiFetch<MeResponse>("/auth/me")
      .then((res) => {
        if (!cancelled) setMe(res);
      })
      .catch(() => {
        if (!cancelled) setMe({ authenticated: false });
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (checking) {
    return <div className="min-h-[85vh]" aria-busy="true" />;
  }

  if (me.authenticated) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-[80vh] items-center px-5 py-16">
      <div className="mx-auto w-full max-w-xl">
        <p className="border-b border-line-strong pb-2 font-mono text-xs text-gray-500">
          Réf. S12-PUB-000 · Accès restreint
        </p>
        <h1 className="mt-8 font-display text-[clamp(3.5rem,14vw,6rem)] font-bold leading-[0.9] normal-case text-[#ece8de]">
          Site-12
        </h1>
        <p className="mt-6 font-serif text-xl leading-relaxed text-[#d6d2c8]">
          Le réseau REDLAKES est réservé aux membres. Connectez-vous avec votre pseudo et votre mot de passe,
          ou créez un compte pour y accéder.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/connexion"
            className="bg-[#c4322b] px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#d63b33]"
          >
            Se connecter
          </Link>
          <Link
            href="/connexion"
            className="border border-line-strong px-6 py-3.5 text-[15px] font-medium text-gray-200 transition-colors hover:border-gray-400 hover:text-white"
          >
            Créer un compte
          </Link>
        </div>
      </div>
    </div>
  );
}
