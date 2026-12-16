import { IntranetTerminal } from "@/components/intranet/IntranetTerminal";

export const metadata = {
  title: "Intranet Site-12",
  description:
    "Terminal intranet du Site-12, adapté à l'affectation et au grade de l'agent connecté.",
};

export default function IntranetPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8">
        <p className="mb-3 flex items-center gap-2 font-mono text-xs text-gray-500">
          Réseau interne du Site-12
        </p>
        <h1 className="font-display text-6xl font-bold text-[#ece8de]">Terminal intranet</h1>
        <p className="mt-4 max-w-2xl text-gray-400">
          Espace réservé au personnel enregistré, adapté à votre affectation. Déposez
          vos rapports RP et consultez les outils propres à votre faction.
        </p>
      </div>

      <IntranetTerminal />
    </div>
  );
}
