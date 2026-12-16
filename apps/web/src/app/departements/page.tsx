import Link from "next/link";
import { API_URL } from "@/lib/api";

export const metadata = { title: "Départements" };

interface ApiDepartment {
  id: string;
  slug: string;
  name: string;
  directorGradeName: string | null;
  utilities: string[];
  objectives: string[];
  _count: { grades: number; teams: number };
}

async function getDepartments(): Promise<ApiDepartment[]> {
  try {
    const res = await fetch(`${API_URL}/departments`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function DepartementsPage() {
  const departments = await getDepartments();

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <p className="mb-8 border-b border-line pb-3 font-mono text-xs text-gray-500">Structure du Site-12</p>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-6xl font-bold text-[#ece8de]">Départements</h1>
          <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-[#d6d2c8]">
            Recherche, sécurité, médical, ingénierie, logistique et renseignement : chaque département avec ses
            effectifs, sa hiérarchie et ses missions.
          </p>
        </div>
        <Link
          href="/departements/site-12"
          className="text-sm font-medium text-gray-200 underline decoration-line-strong underline-offset-4 hover:text-white"
        >
          Organigramme complet du Site-12
        </Link>
      </div>

      {departments.length === 0 ? (
        <p className="border-y border-line py-8 text-center text-gray-400">Aucun département disponible pour le moment.</p>
      ) : (
        <ul className="border-t border-line-strong">
          {departments.map((dept) => (
            <li key={dept.id} className="border-b border-line">
              <Link
                href={`/departements/${dept.slug}`}
                className="group grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-10"
              >
                <div className="min-w-0">
                  <h2 className="font-sans text-lg font-semibold tracking-normal text-gray-100 group-hover:text-white">
                    {dept.name}
                  </h2>
                  {(dept.objectives.length ? dept.objectives : dept.utilities).length > 0 && (
                    <p className="mt-1 text-[15px] text-gray-400">
                      {(dept.objectives.length ? dept.objectives : dept.utilities).slice(0, 4).join(" · ")}
                    </p>
                  )}
                </div>
                <p className="font-mono text-xs leading-6 text-gray-500 sm:text-right">
                  Direction : {dept.directorGradeName ?? "non assignée"}
                  <br />
                  {dept._count.grades} grades · {dept._count.teams} équipes
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
