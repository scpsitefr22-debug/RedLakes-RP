import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Nous rejoindre",
  description: "Le serveur REDLAKES RP n'est pas encore ouvert. Tout se passe sur Discord en attendant.",
};

/**
 * Page publique (voir PUBLIC_PATHS dans middleware.ts), hors RP.
 * Le serveur Minecraft n'est pas ouvert : on ne donne que le Discord, sans
 * adresse, version ni mods. À compléter à l'ouverture.
 */
export default function RejoindrePage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <p className="border-b border-line-strong pb-2 font-mono text-xs text-gray-500">Hors RP · Nous rejoindre</p>
      <h1 className="mt-8 font-display text-5xl font-bold leading-none text-[#ece8de] sm:text-6xl">Nous rejoindre</h1>
      <p className="mt-6 max-w-[56ch] font-serif text-xl leading-relaxed text-[#d6d2c8]">
        Le serveur Minecraft n&apos;est pas encore ouvert. En attendant, tout se passe sur notre Discord : c&apos;est
        là que l&apos;ouverture sera annoncée.
      </p>
      <a
        href={siteConfig.discordInvite}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-block bg-[#c4322b] px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#d63b33]"
      >
        Rejoindre le Discord
      </a>
    </div>
  );
}
