/**
 * Titre affiché d'un grade, au masculin ou au féminin selon le choix fait à la
 * création du personnage. Le nom du grade en base reste la référence (rôles
 * Discord, habilitations, comparaisons) : ceci ne sert qu'à l'affichage.
 * Mêmes mots que assets/minecraft/tenues/src/redlakes/tenues/Feminin.java.
 */
const FEMININS: Record<string, string> = {
  directeur: 'directrice',
  adjoint: 'adjointe',
  président: 'présidente',
  conseiller: 'conseillère',
  soldat: 'soldate',
  caporal: 'caporale',
  sergent: 'sergente',
  lieutenant: 'lieutenante',
  commandant: 'commandante',
  général: 'générale',
  formateur: 'formatrice',
  instructeur: 'instructrice',
  superviseur: 'superviseuse',
  chercheur: 'chercheuse',
  compétent: 'compétente',
  expérimenteur: 'expérimentatrice',
  aguerri: 'aguerrie',
  aguerris: 'aguerrie',
  qualifié: 'qualifiée',
  qualifier: 'qualifiée',
  chef: 'cheffe',
  médical: 'médicale',
  travailleur: 'travailleuse',
  technicien: 'technicienne',
  électricien: 'électricienne',
  electricien: 'électricienne',
  déménageur: 'déménageuse',
  agent: 'agente',
  officier: 'officière',
  policier: 'policière',
  infirmier: 'infirmière',
  assistant: 'assistante',
  civil: 'civile',
};

function memeCasse(modele: string, mot: string): string {
  if (modele.length > 1 && modele === modele.toUpperCase()) return mot.toUpperCase();
  return modele[0] === modele[0].toUpperCase() ? mot[0].toUpperCase() + mot.slice(1) : mot;
}

export function titreGrade(grade: string, feminin: boolean | null | undefined): string {
  if (!feminin) return grade;
  return grade.replace(/\p{L}+/gu, (mot, position: number) => {
    if (/\ben $/i.test(grade.slice(0, position))) return mot; // « Médecin en Chef »
    const f = Object.hasOwn(FEMININS, mot.toLowerCase()) ? FEMININS[mot.toLowerCase()] : null;
    return f ? memeCasse(mot, f) : mot;
  });
}
