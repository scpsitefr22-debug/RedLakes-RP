import { BRANCH_LABELS, BRANCH_ORDER } from "@/lib/grade-labels";

function branchRank(branch: string) {
  const index = BRANCH_ORDER.indexOf(branch);
  return index === -1 ? BRANCH_ORDER.length : index;
}

/** Nom lisible d'une branche : celles du Site-12, sinon le nom de la faction. */
export function branchName(branch: string, factionName: string) {
  return BRANCH_LABELS[branch] ?? factionName;
}

/** Ordre de la hiérarchie : branches du Site-12 dans leur ordre, puis place dans la branche. */
export function compareGrades(
  a: { branch: string; sortOrder: number; name: string },
  b: { branch: string; sortOrder: number; name: string },
) {
  return (
    branchRank(a.branch) - branchRank(b.branch) ||
    a.branch.localeCompare(b.branch) ||
    a.sortOrder - b.sortOrder ||
    a.name.localeCompare(b.name, "fr")
  );
}
