import { StaffDashboard } from "@/components/staff/StaffDashboard";

export const metadata = { title: "Tableau de bord Staff" };

export default function StaffPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8">
        <p className="mb-3 flex items-center gap-2 font-mono text-xs text-gray-500">
          Administration Site-12
        </p>
        <h1 className="font-display text-6xl font-bold text-[#ece8de]">Tableau de bord staff</h1>
        <p className="mt-4 max-w-2xl text-gray-400">
          Candidatures, rapports RP déposés par le personnel et gestion du registre.
          Accès restreint au personnel autorisé.
        </p>
      </div>

      <StaffDashboard />
    </div>
  );
}
