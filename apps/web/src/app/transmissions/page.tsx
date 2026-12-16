import { getTransmissions } from "@/lib/transmissions";
import { siteConfig } from "@/config/site";
import { getSystemStatus } from "@/lib/system-status";
import { TransmissionsFeedConnected } from "@/components/transmissions/TransmissionsFeedConnected";

export const metadata = {
  title: "Transmissions de la Fondation",
  description:
    "Journal radio du Site-12 : transmissions des canaux de la Fondation, classées par niveau d'habilitation.",
};

export default async function TransmissionsPage() {
  const [transmissions, { serverOpen }] = await Promise.all([
    getTransmissions(60),
    getSystemStatus(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8">
        <p className="mb-8 border-b border-line pb-3 font-mono text-xs text-gray-500">Réseau Site-12 · Journal radio</p>
        <h1 className="font-display text-6xl font-bold text-[#ece8de]">Transmissions</h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-[#d6d2c8]">
          Le relais du Site-12 consigne ici chaque transmission des canaux de la Fondation. Les
          identités sont codées et chaque message reste soumis à votre habilitation : rien de
          classifié n&apos;apparaît en clair.
        </p>
      </div>

      {!serverOpen && (
        <p className="mb-6 border-l border-line-strong pl-4 font-serif text-[15px] italic leading-relaxed text-gray-400">
          Hors RP : le serveur n&apos;est pas encore ouvert, ces transmissions viennent des préparatifs. Rejoignez le{" "}
          <a href={siteConfig.discordInvite} target="_blank" rel="noopener noreferrer" className="text-gray-200 underline underline-offset-2 hover:text-white">
            Discord
          </a>{" "}
          pour participer.
        </p>
      )}

      <TransmissionsFeedConnected transmissions={transmissions} />

      <p className="mt-10 text-sm text-gray-400">
        Hors RP : l&apos;activité de la Fondation transite par le{" "}
        <a href={siteConfig.discordInvite} target="_blank" rel="noopener noreferrer" className="text-gray-200 underline underline-offset-2 hover:text-white">
          Discord officiel
        </a>
        .
      </p>
    </div>
  );
}
