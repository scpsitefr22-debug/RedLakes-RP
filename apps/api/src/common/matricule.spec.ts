import { formatMatricule, matriculeCode } from './matricule';

const fondation = {
  faction: 'Fondation SCP',
  factionInfo: { slug: 'fondation' },
};
const dept = (slug: string, directorGradeName: string | null = null) => ({
  slug,
  directorGradeName,
});

describe('matricule S12-CODE-NNNN', () => {
  it('code du departement pour un agent', () => {
    expect(
      formatMatricule({
        ...fondation,
        matriculeNumero: 4827,
        gradeInfo: {
          name: 'Agent',
          branch: 'securite',
          departmentRef: dept('securite', 'Directeur Sécurité'),
        },
      }),
    ).toBe('S12-SEC-4827');
  });

  it('meme numero, code qui change a la mutation', () => {
    const base = { ...fondation, matriculeNumero: 4827 };
    expect(
      formatMatricule({
        ...base,
        gradeInfo: {
          name: 'Chercheur',
          branch: 'scientifique',
          departmentRef: dept('recherche'),
        },
      }),
    ).toBe('S12-SCI-4827');
  });

  it('siege pour le Conseil, DIR pour les directeurs, CD pour la Classe D', () => {
    expect(
      matriculeCode({
        ...fondation,
        matriculeNumero: 1,
        gradeInfo: {
          name: 'Président du Conseil (O1)',
          branch: 'omega',
          departmentRef: dept('direction'),
        },
      }),
    ).toBe('O1');
    expect(
      matriculeCode({
        ...fondation,
        matriculeNumero: 1,
        gradeInfo: {
          name: 'Directeur Sécurité',
          branch: 'securite',
          departmentRef: dept('securite', 'Directeur Sécurité'),
        },
      }),
    ).toBe('DIR');
    expect(
      matriculeCode({
        ...fondation,
        matriculeNumero: 1,
        gradeInfo: {
          name: 'Directeur du Site',
          branch: 'direction',
          departmentRef: dept('direction', 'Directeur du Site'),
        },
      }),
    ).toBe('DIR');
    expect(
      matriculeCode({
        ...fondation,
        matriculeNumero: 1,
        gradeInfo: {
          name: 'Classe D',
          branch: 'classes',
          departmentRef: dept('securite'),
        },
      }),
    ).toBe('CD');
  });

  it('numero sur 4 chiffres, rien hors Fondation', () => {
    expect(
      formatMatricule({ ...fondation, matriculeNumero: 2, gradeInfo: null }),
    ).toBe('S12-GEN-0002');
    expect(
      formatMatricule({
        faction: 'Civil',
        factionInfo: { slug: 'civil' },
        matriculeNumero: 5,
        gradeInfo: null,
      }),
    ).toBeNull();
    expect(
      formatMatricule({ ...fondation, matriculeNumero: null, gradeInfo: null }),
    ).toBeNull();
  });

  it('chaque siege du Conseil a son code, O5 sans siege indique', () => {
    const conseil = (name: string) =>
      matriculeCode({
        ...fondation,
        matriculeNumero: 1,
        gradeInfo: { name, branch: 'omega', departmentRef: dept('direction') },
      });
    expect(conseil('Vice-Président — Sécurité (O2)')).toBe('O2');
    expect(conseil('Conseiller — Services (O5)')).toBe('O5');
    expect(conseil('Conseiller')).toBe('O5');
  });
});
