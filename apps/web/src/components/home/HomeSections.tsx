import Link from "next/link";
import { API_URL } from "@/lib/api";
import { classHex, type SCPClass } from "@/data/scp";
import { DocSection } from "@/components/home/DocSection";
import { PhotoPlate } from "@/components/site12/PhotoPlate";
import { photoById, type Site12Photo } from "@/data/site12-photos";

/* ---------------------------------------------------------------- § 1 */

export function PresentationSection() {
  return (
    <DocSection num={1} label="Présentation">
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
        <div className="max-w-[62ch] flex-1 space-y-4 font-serif text-lg leading-[1.75] text-[#d6d2c8]">
          <p>
            Le Site-12 est le dernier grand site de la Fondation encore en activité. Officiellement, il n&apos;existe
            pas : les habitants de RedLakes voient une base de l&apos;armée, des barbelés et des convois.
          </p>
          <p>
            On y entre comme Classe D, agent de sécurité, chercheur ou médecin. On y monte en grade par ce
            qu&apos;on fait sur le terrain. Les dossiers des anomalies, les rapports et les ordres circulent sur ce réseau,
            sous votre matricule.
          </p>
        </div>
        <aside className="border-t border-line-strong pt-3 text-sm text-gray-400 lg:w-56">
          <p className="mb-1 font-mono text-xs text-gray-200">Note</p>
          <p>
            Dans la Fondation, on vous appelle par votre matricule. Votre nom n&apos;apparaît que sur votre
            dossier personnel.
          </p>
        </aside>
      </div>
    </DocSection>
  );
}

/* ---------------------------------------------------------------- § 2 */

const VISITE = ["gate-a-ascenseur", "salle-du-conseil", "scp-718", "zone-classe-d"]
  .map(photoById)
  .filter((p): p is Site12Photo => Boolean(p));

export function SiteEnImagesSection() {
  return (
    <DocSection num={2} label="Le site en images" action={{ label: "Toutes les archives", href: "/galerie" }}>
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
        {VISITE.map((p) => (
          <PhotoPlate key={p.id} photo={p} sizes="(min-width: 640px) 50vw, 100vw" />
        ))}
      </div>
    </DocSection>
  );
}

/* ---------------------------------------------------------------- § 3 */

interface ApiScp {
  id: string;
  slug: string;
  number: string;
  name: string;
  class: SCPClass;
  minClearanceLevel?: number | null;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function RegistreSection() {
  const all = (await getJson<ApiScp[]>("/scp")) ?? [];
  if (all.length === 0) return null;
  const rows = all.slice(0, 6);

  return (
    <DocSection num={3} label="Registre des dossiers" action={{ label: `Les ${all.length} dossiers`, href: "/wiki" }}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[15px]">
          <thead>
            <tr className="border-y border-line-strong text-left font-mono text-xs text-gray-500">
              <th className="px-3 py-2.5 font-medium">Objet</th>
              <th className="px-3 py-2.5 font-medium">Désignation</th>
              <th className="px-3 py-2.5 font-medium">Classe</th>
              <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Accès</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.id} className={`border-b border-line ${i % 2 ? "bg-white/[0.02]" : ""}`}>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-gray-300">{s.number}</td>
                <td className="px-3 py-3">
                  <Link href={`/wiki/${s.slug}`} className="text-gray-100 hover:text-white hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="px-3 py-3" style={{ color: classHex[s.class] ?? "#cdd4dd" }}>
                  {s.class}
                </td>
                <td className="hidden whitespace-nowrap px-3 py-3 font-mono text-gray-400 sm:table-cell">
                  Niv. {s.minClearanceLevel ?? 1}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DocSection>
  );
}

/* ---------------------------------------------------------------- § 4 */

interface ApiFaction {
  slug: string;
  name: string;
  tagline?: string | null;
}

/** La Fondation d'abord, puis la surface, puis les groupes de l'ombre. */
const FACTION_ORDER = ["fondation", "aegis", "police", "gouvernement", "civil", "crime", "chaos", "goc", "main-serpent"];

export async function OrganisationsSection() {
  const factions = (await getJson<ApiFaction[]>("/factions")) ?? [];
  if (factions.length === 0) return null;
  const sorted = [...factions].sort((a, b) => {
    const ia = FACTION_ORDER.indexOf(a.slug);
    const ib = FACTION_ORDER.indexOf(b.slug);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <DocSection num={4} label="Organisations" action={{ label: "Toutes les organisations", href: "/factions" }}>
      <ul>
        {sorted.map((f, i) => (
          <li key={f.slug} className={i < sorted.length - 1 ? "border-b border-line" : ""}>
            <Link
              href={`/factions/${f.slug}`}
              className="group flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-8"
            >
              <span className="font-display text-2xl font-semibold text-gray-100 group-hover:text-white sm:w-72 sm:shrink-0">
                {f.name}
              </span>
              {f.tagline && <span className="font-serif italic text-gray-400">{f.tagline}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </DocSection>
  );
}
