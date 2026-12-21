"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { useSystemStatus, type AlertLevel } from "@/hooks/useSystemStatus";
import { apiFetch } from "@/lib/api";
import { PhotoPlate } from "@/components/site12/PhotoPlate";
import { photoById } from "@/data/site12-photos";

const ALERT: Record<AlertLevel, { label: string; color: string }> = {
  NORMAL: { label: "Normal", color: "#7cc796" },
  VIGILANCE: { label: "Vigilance", color: "#f0c95a" },
  ALERTE: { label: "Alerte", color: "#f0a640" },
  CRISE: { label: "Crise", color: "#ef5b52" },
};

interface ScpLite {
  class: string;
}

/**
 * En-tête de l'accueil, mis en page comme la première page d'un dossier :
 * référence, grand titre, chapeau en police de lecture, et à droite une
 * « fiche de situation » avec de vraies données (niveau d'alerte, registre),
 * puis le cliché de la base vue de l'extérieur (la façade militaire).
 */
export function HomeHero() {
  const status = useSystemStatus();
  const [scps, setScps] = useState<ScpLite[] | null>(null);

  useEffect(() => {
    apiFetch<ScpLite[]>("/scp")
      .then(setScps)
      .catch(() => setScps([]));
  }, []);

  const alert = ALERT[status.alertLevel];
  const exterieur = photoById("exterieur");
  const keter = scps?.filter((s) => s.class === "Keter").length;

  const rows: { label: string; value: React.ReactNode }[] = [
    {
      label: "Niveau d'alerte",
      value: <span style={{ color: alert.color }}>{alert.label}</span>,
    },
    { label: "Dossiers au registre", value: scps ? scps.length : "…" },
    { label: "Objets Keter", value: keter ?? "…" },
    {
      label: "État du site",
      value: status.maintenance ? "Travaux en cours" : status.serverOpen ? "Opérationnel" : "Mise en service prochaine",
    },
    { label: "Recrutement", value: "Sur place uniquement" },
  ];

  return (
    <section className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pb-16 pt-14 lg:flex-row lg:items-end lg:gap-16 lg:pb-20 lg:pt-20">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs tracking-wide text-gray-500">
            Réf. S12-PUB-001 · Document public · Diffusion : personnel habilité
          </p>
          <h1 className="mt-6 font-display text-[clamp(4rem,16vw,7.5rem)] font-bold leading-[0.9] tracking-[-0.01em] text-[#ece8de] normal-case">
            Site-12
          </h1>
          <p className="mt-6 max-w-[34ch] font-serif text-[1.375rem] leading-normal text-[#d6d2c8]">
            Sous une base militaire de RedLakes, la Fondation garde ce qui ne doit jamais sortir. En surface,
            la ville continue de vivre sans rien savoir.
          </p>
          <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-gray-400">
            Chaque membre du personnel y porte un matricule, un grade et une habilitation. On ne monte qu&apos;au
            mérite, sur rapport de ses supérieurs. Personne n&apos;achète sa place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/wiki"
              className="bg-[#c4322b] px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#d63b33]"
            >
              Consulter le registre
            </Link>
            <a
              href={siteConfig.discordInvite}
              target="_blank"
              rel="noreferrer"
              className="border border-line-strong px-6 py-3.5 text-[15px] font-medium text-gray-200 transition-colors hover:border-gray-400 hover:text-white"
            >
              Canal de liaison (Discord)
            </a>
          </div>
        </div>

        <div className="w-full lg:w-[380px]">
          <p className="border-b border-line-strong pb-2 font-mono text-xs text-gray-400">Fiche de situation</p>
          <dl className="font-mono text-sm">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                <dt className="font-sans text-gray-400">{r.label}</dt>
                <dd className="text-right text-gray-200">{r.value}</dd>
              </div>
            ))}
          </dl>
          {status.alertNote && (
            <p className="mt-3 font-serif text-sm italic text-gray-400">{status.alertNote}</p>
          )}
        </div>
      </div>
      {exterieur && (
        <div className="mx-auto max-w-6xl px-5 pb-14">
          <PhotoPlate photo={exterieur} eager sizes="(min-width: 1152px) 1112px, 100vw" />
        </div>
      )}
    </section>
  );
}
