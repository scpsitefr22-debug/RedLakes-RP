"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, MessageCircle, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { TitreChoix } from "@/components/ui/TitreChoix";

interface MeResponse {
  authenticated: boolean;
  user?: { onboarded: boolean; discordLinked: boolean };
}

export function BienvenueTerminal() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [needsDiscord, setNeedsDiscord] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [titreFeminin, setTitreFeminin] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const me = await apiFetch<MeResponse>("/auth/me");
        if (!me.authenticated) {
          router.replace("/connexion");
          return;
        }
        if (me.user?.onboarded) {
          router.replace("/dashboard");
          return;
        }
        // Discord est obligatoire pour tout compte, quelle que soit la
        // methode d'inscription — voir POST /auth/onboarding/complete
        // qui refuse aussi sans discordId (meme regle cote serveur).
        setNeedsDiscord(!me.user?.discordLinked);
      } catch {
        router.replace("/connexion");
        return;
      }
      setChecking(false);
    })();
  }, [router]);

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/players/me", {
        method: "PATCH",
        body: JSON.stringify({
          rpFirstName: firstName.trim() || undefined,
          rpLastName: lastName.trim() || undefined,
          titreFeminin: titreFeminin ?? undefined,
        }),
      });
      await apiFetch("/auth/onboarding/complete", { method: "POST" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-mono text-gray-500">
        Initialisation du dossier personnel...
      </div>
    );
  }

  if (needsDiscord) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded border border-redlake/50 bg-redlake/10">
            <MessageCircle className="h-8 w-8 text-redlake-glow" />
          </div>
          <p className="font-mono text-xs tracking-[0.3em] text-redlake-glow">
            COMPTE REDLAKES // LIAISON DISCORD
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">
            Liez votre compte Discord
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            Obligatoire — nécessaire pour la synchronisation avec le bot
            (grades, notifications) et pour confirmer votre appartenance à
            la communauté REDLAKES. Vous ne pouvez pas continuer sans.
          </p>
        </div>

        <div className="hologram-border space-y-4 rounded-lg p-6">
          <a
            href="/api/auth/discord"
            className="flex w-full items-center justify-center gap-3 rounded border border-[#5865F2]/50 bg-[#5865F2]/15 py-4 font-mono text-sm uppercase tracking-wider text-white transition-colors hover:bg-[#5865F2]/25"
          >
            <MessageCircle className="h-5 w-5 text-[#aab1ff]" />
            Lier mon compte Discord
            <ChevronRight className="h-4 w-4 text-gray-500" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded border border-redlake/50 bg-redlake/10">
          <UserPlus className="h-8 w-8 text-redlake-glow" />
        </div>
        <p className="font-mono text-xs tracking-[0.3em] text-redlake-glow">
          COMPTE REDLAKES // ÉTAPE FINALE
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white">
          Bienvenue sur REDLAKES
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Il ne reste plus qu&apos;à créer votre personnage pour accéder à
          votre dossier.
        </p>
      </div>

      <div className="hologram-border space-y-4 rounded-lg p-6">
        <p className="font-mono text-[10px] tracking-widest text-gray-600">
          IDENTITÉ RP
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-xs text-gray-500">Prénom RP</span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={32}
              placeholder="Jean"
              className="w-full rounded border border-metal bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-redlake/50"
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-xs text-gray-500">Nom RP</span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={32}
              placeholder="Dupont"
              className="w-full rounded border border-metal bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-redlake/50"
            />
          </label>
        </div>
        <TitreChoix value={titreFeminin} onChange={setTitreFeminin} disabled={busy} />
        {error && <p className="font-mono text-xs text-redlake-glow">{error}</p>}
        <button
          type="button"
          onClick={confirm}
          disabled={busy || titreFeminin === null}
          className="w-full rounded border border-redlake bg-redlake/20 py-3 font-mono text-sm uppercase tracking-wider text-white transition-colors hover:bg-redlake/30 disabled:opacity-50"
        >
          {busy ? "Création..." : "Créer mon personnage"}
        </button>
        <p className="text-center font-mono text-[10px] text-gray-600">
          Le prénom et le nom sont facultatifs. Tout se change plus tard depuis
          votre dossier.
        </p>
      </div>
    </div>
  );
}
