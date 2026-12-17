/**
 * Matricule RP du personnel de la Fondation : « S12-CODE-NNNN ».
 *  - NNNN : numéro personnel (Player.matriculeNumero), attribué par la base à
 *    la création du personnage, gardé à vie, jamais réattribué ;
 *  - CODE : déduit du grade actuel, il change avec les mutations :
 *      O1…O5 Conseil Oméga, selon le siège (O1 = Président du Conseil)
 *      DIR Directeur du Site et directeurs de département
 *      CD  personnel détenu (Classe D)
 *      SEC / SCI / MAI / GEN selon le département.
 * Hors Fondation, aucun matricule n'est affiché (la ville ignore la Fondation) :
 * la fonction renvoie null, mais le numéro reste réservé au personnage.
 */

const DEPARTMENT_CODES: Record<string, string> = {
  securite: 'SEC',
  recherche: 'SCI',
  maintenance: 'MAI',
  general: 'GEN',
  direction: 'DIR',
};

export interface MatriculeSource {
  matriculeNumero: number | null;
  faction: string;
  factionInfo?: { slug: string } | null;
  gradeInfo?: {
    name: string;
    branch: string;
    departmentRef?: { slug: string; directorGradeName?: string | null } | null;
  } | null;
}

export function matriculeCode(p: MatriculeSource): string {
  const grade = p.gradeInfo;
  if (!grade) return 'GEN';
  if (grade.branch === 'omega') {
    // Siège au Conseil, lu dans le grade : « Président du Conseil (O1) » -> O1.
    const seat = /\(O([1-9])\)/.exec(grade.name);
    return seat ? `O${seat[1]}` : 'O5';
  }
  const dept = grade.departmentRef;
  if (
    grade.branch === 'direction' ||
    (dept?.directorGradeName && dept.directorGradeName === grade.name)
  ) {
    return 'DIR';
  }
  if (grade.branch === 'classes') return 'CD';
  return (dept && DEPARTMENT_CODES[dept.slug]) ?? 'GEN';
}

export function isFoundation(
  p: Pick<MatriculeSource, 'faction' | 'factionInfo'>,
): boolean {
  return (
    p.factionInfo?.slug === 'fondation' || /fondation/i.test(p.faction ?? '')
  );
}

export function formatMatricule(p: MatriculeSource): string | null {
  if (p.matriculeNumero == null || !isFoundation(p)) return null;
  return `S12-${matriculeCode(p)}-${String(p.matriculeNumero).padStart(4, '0')}`;
}
