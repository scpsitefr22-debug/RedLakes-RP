import { titreGrade } from './titre-grade';

describe('titre du grade au féminin', () => {
  it.each([
    ['Directeur Scientifique', 'Directrice Scientifique'],
    ['Adjoint-Directeur Général', 'Adjointe-Directrice Générale'],
    ['Directeur-Adjoint Médical', 'Directrice-Adjointe Médicale'],
    ['Vice-Président — Sécurité (O2)', 'Vice-Présidente — Sécurité (O2)'],
    ['Chef de Com.', 'Cheffe de Com.'],
    ["Chef d'équipe", "Cheffe d'équipe"],
    ['Scientifique Qualifier', 'Scientifique Qualifiée'],
    ['Electricien', 'Électricienne'],
    ['ADJOINT', 'ADJOINTE'],
    ['Responsable Garde D', 'Responsable Garde D'],
    ['Médecin en Chef', 'Médecin en Chef'],
  ])('%s → %s', (grade, attendu) => {
    expect(titreGrade(grade, true)).toBe(attendu);
  });

  it('ne change rien au masculin', () => {
    expect(titreGrade('Directeur Scientifique', false)).toBe('Directeur Scientifique');
    expect(titreGrade('Directeur Scientifique', undefined)).toBe('Directeur Scientifique');
  });
});
