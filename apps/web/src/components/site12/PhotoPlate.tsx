import Image from "next/image";
import { photoSrc, type Site12Photo } from "@/data/site12-photos";

/**
 * Cliché d'archive : l'image, puis une légende de dossier
 * (référence, intitulé, zone) sous un filet. Pas de cadre ni d'ombre.
 */
export function PhotoPlate({
  photo,
  sizes = "(min-width: 1024px) 1024px, 100vw",
  eager = false,
  className = "",
}: {
  photo: Site12Photo;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <figure className={className}>
      <Image
        src={photoSrc(photo)}
        alt={photo.titre}
        width={1600}
        height={900}
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        className="block h-auto w-full bg-black"
      />
      <figcaption className="flex items-baseline justify-between gap-4 border-b border-line py-2 text-[13px]">
        <span className="min-w-0 text-gray-300">
          <span className="mr-2 font-mono text-xs text-gray-500">{photo.ref}</span>
          {photo.titre}
        </span>
        <span className="shrink-0 font-mono text-xs text-gray-500">{photo.zone}</span>
      </figcaption>
    </figure>
  );
}
