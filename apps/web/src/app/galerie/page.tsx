"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { SITE12_PHOTOS, photoSrc } from "@/data/site12-photos";

/**
 * Archives photographiques du Site-12 : les vrais clichés pris en jeu
 * (data/site12-photos.ts), classés par zone. Remplace les anciennes images
 * de remplacement servies par l'API (/gallery), qui ne montraient rien.
 */
export default function GaleriePage() {
  const zones = useMemo(() => ["Toutes", ...Array.from(new Set(SITE12_PHOTOS.map((p) => p.zone)))], []);
  const [zone, setZone] = useState("Toutes");
  const [index, setIndex] = useState<number | null>(null);

  const photos = zone === "Toutes" ? SITE12_PHOTOS : SITE12_PHOTOS.filter((p) => p.zone === zone);

  const close = useCallback(() => setIndex(null), []);
  const prev = useCallback(
    () => setIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length)),
    [photos.length],
  );
  const next = useCallback(() => setIndex((i) => (i === null ? null : (i + 1) % photos.length)), [photos.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, close, prev, next]);

  const active = index !== null ? photos[index] : null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <p className="font-mono text-xs text-gray-500">Réf. S12-PH · Archives photographiques</p>
      <h1 className="mt-4 font-display text-6xl font-bold text-[#ece8de]">Galerie</h1>
      <p className="mt-4 max-w-[60ch] font-serif text-lg leading-relaxed text-[#d6d2c8]">
        Clichés pris dans l&apos;enceinte du Site-12, de la base en surface jusqu&apos;aux cellules de confinement.
        Toute diffusion hors du personnel habilité est interdite.
      </p>

      <nav className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-b border-line pb-3 text-sm" aria-label="Zones">
        {zones.map((z) => (
          <button
            key={z}
            type="button"
            onClick={() => setZone(z)}
            className={
              zone === z
                ? "text-white underline decoration-[#c4322b] decoration-2 underline-offset-[6px]"
                : "text-gray-500 hover:text-gray-200"
            }
          >
            {z}
          </button>
        ))}
      </nav>

      <div className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p, i) => (
          <button key={p.id} type="button" onClick={() => setIndex(i)} className="group text-left">
            <Image
              src={photoSrc(p)}
              alt={p.titre}
              width={1600}
              height={900}
              sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
              className="block h-auto w-full bg-black opacity-90 transition-opacity group-hover:opacity-100"
            />
            <span className="block border-b border-line py-2">
              <span className="block font-mono text-xs text-gray-500">
                {p.ref} · {p.zone}
              </span>
              <span className="mt-0.5 block text-[14px] text-gray-300 group-hover:text-white">{p.titre}</span>
            </span>
          </button>
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-4"
          onClick={close}
          role="dialog"
          aria-label={active.titre}
        >
          <button type="button" onClick={close} className="absolute right-6 top-6 text-gray-400 hover:text-white" aria-label="Fermer">
            <X className="h-6 w-6" />
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-white"
                aria-label="Précédent"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-white"
                aria-label="Suivant"
              >
                <ChevronRight className="h-7 w-7" />
              </button>
            </>
          )}
          <div className="w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <Image
              src={photoSrc(active)}
              alt={active.titre}
              width={1600}
              height={900}
              sizes="100vw"
              className="mx-auto block h-auto max-h-[82vh] w-auto"
            />
            <p className="mx-auto mt-3 max-w-6xl text-center text-sm text-gray-300">
              <span className="mr-2 font-mono text-xs text-gray-500">{active.ref}</span>
              {active.titre} · <span className="text-gray-500">{active.zone}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
