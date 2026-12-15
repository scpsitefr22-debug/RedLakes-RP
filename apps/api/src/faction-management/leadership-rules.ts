/**
 * Règles des chefs de faction (décision du fondateur, 2026-10-10) :
 * - le chef et ses adjoints gèrent leur faction sans être staff ;
 * - les adjoints ont les mêmes pouvoirs que le chef, sauf nommer des adjoints ;
 * - personne ne touche à un grade égal ou supérieur au sien (sinon un adjoint
 *   pourrait se placer au-dessus de son chef) ; seul l'admin passe outre.
 * Fonctions pures : testées dans leadership-rules.spec.ts.
 */

export type LeaderRole = 'ADMIN' | 'CHEF' | 'ADJOINT';

export interface RankedGrade {
  id: string;
  branch: string;
  sortOrder: number;
  clearanceLevel: number;
}

export function leaderRole(
  faction: { chefId: string | null; deputyIds: string[] },
  user: { id: string; role: string },
): LeaderRole | null {
  if (user.role === 'ADMIN') return 'ADMIN';
  if (faction.chefId === user.id) return 'CHEF';
  if (faction.deputyIds.includes(user.id)) return 'ADJOINT';
  return null;
}

/**
 * a est-il strictement au-dessus de b ? Dans une même branche, c'est la place
 * dans la hiérarchie (1 = le plus haut) ; entre deux branches (Fondation, qui
 * en a plusieurs), c'est l'habilitation.
 */
export function outranks(a: RankedGrade, b: RankedGrade): boolean {
  if (a.id === b.id) return false;
  if (a.branch === b.branch) return a.sortOrder < b.sortOrder;
  return a.clearanceLevel > b.clearanceLevel;
}

/**
 * Grades qu'un responsable peut manipuler : ceux strictement sous le sien.
 * L'admin les a tous ; un responsable sans grade dans la faction n'en a aucun.
 */
export function gradesUnder<T extends RankedGrade>(
  role: LeaderRole,
  leaderGrade: RankedGrade | null,
  grades: T[],
): T[] {
  if (role === 'ADMIN') return grades;
  if (!leaderGrade) return [];
  return grades.filter((g) => outranks(leaderGrade, g));
}

/**
 * Un réordonnancement proposé par un responsable n'échange que les places des
 * grades qu'il domine : dans chaque branche, les places (sortOrder) libérées
 * doivent être exactement celles réoccupées. Ainsi les grades au-dessus de
 * lui ne bougent jamais. Renvoie un message d'erreur, ou null si c'est valide.
 */
export function checkReorder(
  moves: { id: string; branch: string; from: number; to: number }[],
): string | null {
  const byBranch = new Map<string, { from: number[]; to: number[] }>();
  for (const move of moves) {
    const slots = byBranch.get(move.branch) ?? { from: [], to: [] };
    slots.from.push(move.from);
    slots.to.push(move.to);
    byBranch.set(move.branch, slots);
  }
  for (const slots of byBranch.values()) {
    const from = [...slots.from].sort((x, y) => x - y).join(',');
    const to = [...slots.to].sort((x, y) => x - y).join(',');
    if (from !== to) {
      return 'Tu ne peux échanger que les places des grades situés sous le tien.';
    }
  }
  return null;
}

/**
 * Le responsable peut-il donner targetGrade à ce membre ? Renvoie un message
 * d'erreur lisible, ou null si c'est permis.
 */
export function checkAssignment(input: {
  role: LeaderRole;
  leaderGrade: RankedGrade | null;
  memberIsSelf: boolean;
  memberIsChef: boolean;
  memberGrade: RankedGrade | null;
  targetGrade: RankedGrade;
}): string | null {
  if (input.role === 'ADMIN') return null;
  if (input.memberIsSelf) return 'Tu ne peux pas changer ton propre grade.';
  if (input.memberIsChef)
    return 'Seul le staff peut changer le grade du chef de faction.';
  if (!input.leaderGrade) {
    return "Ton personnage dans cette faction n'a pas de grade : demande au staff de t'en donner un.";
  }
  if (input.memberGrade && !outranks(input.leaderGrade, input.memberGrade)) {
    return 'Ce membre a un grade égal ou supérieur au tien.';
  }
  if (!outranks(input.leaderGrade, input.targetGrade)) {
    return 'Tu ne peux donner que des grades situés sous le tien.';
  }
  return null;
}
