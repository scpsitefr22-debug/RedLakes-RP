import { cookies } from "next/headers";
import { type SCPClass } from "@/data/scp";
import { API_URL } from "@/lib/api";
import { WikiCatalog } from "@/components/wiki/WikiCatalog";
import { RecentlyViewed } from "@/components/wiki/RecentlyViewed";

export const metadata = {
  title: "Wiki SCP",
};

interface ApiScpObject {
  id: string;
  slug: string;
  number: string;
  name: string;
  class: SCPClass;
  threatLevel: number;
  description: string;
  personnelAssigned: number | null;
}

type ScpListResult =
  | { status: "ok"; objects: ApiScpObject[] }
  | { status: "error" };

/**
 * Ne transmettait jamais le cookie de session — tout visiteur, y compris
 * un membre du staff habilite, ne voyait que le sous-ensemble public de
 * la base SCP dans le catalogue (les fiches restreintes par departement/
 * habilitation restaient accessibles par URL directe via /wiki/[id], deja
 * corrige, mais jamais listees ici). Meme correctif que evenements/[id]
 * et factions/[id].
 */
async function getScpObjects(): Promise<ScpListResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get("redlakes_token")?.value;
  try {
    const res = await fetch(`${API_URL}/scp`, {
      cache: "no-store",
      headers: token ? { Cookie: `redlakes_token=${token}` } : undefined,
    });
    if (!res.ok) return { status: "error" };
    return { status: "ok", objects: await res.json() };
  } catch {
    return { status: "error" };
  }
}

export default async function WikiPage() {
  const result = await getScpObjects();
  const scpObjects = result.status === "ok" ? result.objects : [];

  const keter = scpObjects.filter((s) => s.class === "Keter").length;
  const stats = [
    { label: "Dossiers au registre", value: scpObjects.length },
    { label: "Classe Keter", value: keter },
  ].filter((s) => s.value > 0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <div className="mb-10 border-b border-line pb-8">
        <p className="border-b border-line pb-3 font-mono text-xs text-gray-500">
          Fondation SCP · Site-12 · Archives des anomalies
        </p>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="font-display text-6xl font-bold text-[#ece8de]">Registre des anomalies</h1>
            <p className="mt-4 font-serif text-lg leading-relaxed text-[#d6d2c8]">
              Objets, entités et phénomènes confinés au Site-12. Chaque dossier contient les procédures de
              confinement, l&apos;historique, les journaux d&apos;incidents et les addendums.
            </p>
          </div>
          {stats.length > 0 && (
            <dl className="font-mono text-sm">
              {stats.map((s) => (
                <div key={s.label} className="flex justify-between gap-10 border-b border-line py-1.5">
                  <dt className="font-sans text-gray-400">{s.label}</dt>
                  <dd className="text-gray-100">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <RecentlyViewed />

      {result.status === "error" ? (
        <div className="hologram-border p-8 text-center text-red-300">
          Le service est momentanément indisponible (il peut mettre jusqu&apos;à une minute à se
          réveiller après une période d&apos;inactivité). Rechargez la page dans quelques instants.
        </div>
      ) : scpObjects.length === 0 ? (
        <div className="hologram-border p-8 text-center text-gray-400">
          Aucun objet disponible pour le moment.
        </div>
      ) : (
        <WikiCatalog scpObjects={scpObjects} />
      )}
    </div>
  );
}
