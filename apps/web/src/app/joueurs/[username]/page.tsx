import Link from "next/link";
import { notFound } from "next/navigation";
import { API_URL } from "@/lib/api";
import { findGradeMeta } from "@/data/rp-grades";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { isFoundationFaction } from "@/lib/matricule";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  await params;
  return { title: "Dossier individuel" };
}

async function getPlayer(username: string) {
  try {
    const res = await fetch(
      `${API_URL}/players/${encodeURIComponent(username)}`,
      { cache: "no-store" },
    );
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function JoueurProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const player = await getPlayer(decodeURIComponent(username));
  if (!player) notFound();

  const rpName = [player.rpFirstName, player.rpLastName].filter(Boolean).join(" ");
  const gradeDescription: string | undefined =
    player.gradeInfo?.description ?? findGradeMeta(player.grade)?.description;

  const foundation = isFoundationFaction(player.faction) && player.matricule;
  const facts: { label: string; value: string }[] = [
    { label: "Grade", value: player.gradeTitre ?? player.grade },
    { label: "Organisation", value: player.faction },
    ...(player.teamName ? [{ label: "Équipe", value: player.teamName }] : []),
    { label: "Réputation", value: `${player.reputation} / 100` },
    { label: "Médailles", value: player.medals?.length ? player.medals.join(", ") : "Aucune" },
    {
      label: "Dernière promotion",
      value: player.roleUpdatedAt ? new Date(player.roleUpdatedAt).toLocaleDateString("fr-FR") : "—",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-10">
      <p className="border-b border-line pb-3 font-mono text-xs text-gray-500">
        <Link href="/joueurs" className="hover:text-white">
          Registre du personnel
        </Link>{" "}
        / Dossier individuel
      </p>

      <div className="mt-10 flex flex-wrap items-end gap-6">
        {(player.user.avatarUrl || player.user.minecraftUsername) && (
          <PlayerAvatar
            avatarUrl={player.user.avatarUrl}
            minecraftUsername={player.user.minecraftUsername}
            alt=""
            className="h-24 w-24 border border-line-strong"
          />
        )}
        <div className="min-w-0">
          {foundation ? (
            <>
              <p className="font-mono text-xs text-gray-500">Matricule</p>
              <h1 className="font-mono text-5xl font-medium tracking-wide text-[#ece8de]">{player.matricule}</h1>
              {rpName && <p className="mt-2 text-lg text-gray-300">{rpName}</p>}
            </>
          ) : (
            <h1 className="font-display text-5xl font-bold text-[#ece8de]">{rpName || "Sans nom"}</h1>
          )}
        </div>
      </div>

      <dl className="mt-10 grid border-y border-line-strong sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label} className="border-b border-line px-4 py-3 sm:border-r">
            <dt className="text-xs text-gray-500">{f.label}</dt>
            <dd className="mt-1 text-gray-100">{f.value}</dd>
          </div>
        ))}
      </dl>

      {gradeDescription && (
        <p className="mt-8 max-w-[65ch] font-serif text-lg leading-relaxed text-[#d6d2c8]">{gradeDescription}</p>
      )}

      {player.sanctions > 0 && (
        <p className="mt-6 border-l border-red-400/60 pl-4 text-sm text-red-300">
          Sanctions actives au dossier : {player.sanctions}
        </p>
      )}
    </div>
  );
}
