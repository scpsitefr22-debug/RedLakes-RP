import { API_URL } from "@/lib/api";
import { JoueursCatalog } from "@/components/joueurs/JoueursCatalog";

export const metadata = { title: "Registre du personnel" };

interface ApiPlayer {
  id: string;
  matricule?: string | null;
  grade: string;
  faction: string;
  teamName?: string | null;
  rpFirstName?: string | null;
  rpLastName?: string | null;
  reputation: number;
  medals: string[];
  roleUpdatedAt?: string;
  user: { minecraftUsername: string | null; username: string | null; avatarUrl: string };
}

async function getPlayers(): Promise<ApiPlayer[]> {
  try {
    const res = await fetch(`${API_URL}/players`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function JoueursPage() {
  const players = await getPlayers();

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <p className="mb-8 border-b border-line pb-3 font-mono text-xs text-gray-500">Réseau interne · Registre du personnel</p>
      <h1 className="font-display text-6xl font-bold text-[#ece8de]">Registre du personnel</h1>
      <p className="mb-10 mt-4 max-w-2xl font-serif text-lg leading-relaxed text-[#d6d2c8]">
        Le personnel en service et les habitants recensés. À la Fondation, chacun est inscrit sous son matricule ;
        les dossiers sont mis à jour à chaque promotion.
      </p>

      {players.length === 0 ? (
        <p className="border-y border-line py-8 text-center text-gray-400">Aucun dossier au registre pour le moment.</p>
      ) : (
        <JoueursCatalog players={players} />
      )}
    </div>
  );
}
