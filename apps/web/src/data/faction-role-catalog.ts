/**
 * Catégories de rôles par faction — affichage site (onglets Factions).
 * Fondation : généré depuis rp-grades.ts (Google Sheet Site-12).
 */
import { isCityFaction } from "@/lib/faction-stats";
import { rpGrades, type RpBranch } from "./rp-grades";
import { honoraryTitles, isHonoraryGradeName, redlakesRpRules } from "./redlakes-rp-rules";

export interface FactionRoleEntry {
  name: string;
  /** Anciens noms en base qui reprennent ce texte (grade renommé entre-temps). */
  aliases?: string[];
  description: string;
  missions?: string[];
  clearance?: 1 | 2 | 3 | 4 | 5;
  /** Sections du site accessibles avec ce rôle */
  siteAccess?: string[];
  pay?: number | null;
  quota?: number | null;
  /**
   * Rythme de service (AEGIS) : « permanent » = à plein temps ; « active » =
   * vie civile en ville, rôle revêtu seulement lors des activations.
   */
  rhythm?: "permanent" | "active";
}

export interface FactionRoleCategory {
  id: string;
  label: string;
  summary: string;
  color: string;
  roles: FactionRoleEntry[];
}

const BRANCH_META: Record<
  RpBranch,
  { label: string; summary: string; color: string }
> = {
  omega: {
    label: "Conseil Oméga",
    summary: "Autorité suprême du Site-12. Promotions au mérite RP, pas de niveaux automatiques.",
    color: "#8b0a0a",
  },
  direction: {
    label: "Direction",
    summary: "Direction opérationnelle du site, sous l'autorité du Conseil.",
    color: "#991b1b",
  },
  securite: {
    label: "Sécurité",
    summary: "Protection du site, confinement SCP, équipes d'intervention et armurerie.",
    color: "#1e40af",
  },
  scientifique: {
    label: "Scientifique",
    summary: "Recherche, expériences, chambres SCP, archives et personnel médical.",
    color: "#15803d",
  },
  maintenance: {
    label: "Maintenance",
    summary: "Entretien, réparation, livraison et équipes techniques.",
    color: "#c2410c",
  },
  general: {
    label: "Général",
    summary: "Secrétariat, restauration, nettoyage, communication interne.",
    color: "#6b7280",
  },
  classes: {
    label: "Personnel détenu",
    summary: "Classe D, Classe B et Classe S — personnel de confinement.",
    color: "#374151",
  },
};

const SITE_LABELS: Record<string, string> = {
  overview: "Vue d'ensemble",
  fondation: "Fondation",
  omega: "Conseil Oméga",
  direction: "Direction",
  departements: "Départements",
  securite: "Sécurité",
  scientifique: "Scientifique",
  maintenance: "Maintenance",
  general: "Général",
  teams: "Équipes",
  chambers: "Chambres SCP",
  experiences: "Expériences",
  medical: "Médical",
  armory: "Armement",
  secretariat: "Secrétariat",
  services: "Services",
  detention: "Détention",
  "access-matrix": "Matrice d'accès",
  mtf: "Forces Mobiles",
  "transmissions-public": "Transmissions",
  "transmissions-restricted": "Transmissions restreintes",
  "transmissions-classified": "Transmissions classifiées",
};

/** Valeurs d'un grade en base, réglées par le staff (grille des accès, fiche du grade). */
export interface LiveGradeValues {
  slug: string;
  name: string;
  branch: string;
  description: string | null;
  objectives: string[];
  clearanceLevel: number;
  siteSections: string[];
  pay: number | null;
  quota: number | null;
}

interface RoleSource {
  name: string;
  branch: string;
  description: string;
  objectives: string[];
  clearance: 1 | 2 | 3 | 4 | 5;
  siteSections: string[];
  pay: number | null;
  quota: number | null;
}

function fromLive(g: LiveGradeValues): RoleSource {
  return {
    name: g.name,
    branch: g.branch,
    description: g.description ?? "",
    objectives: g.objectives,
    clearance: Math.min(5, Math.max(1, Math.round(g.clearanceLevel))) as RoleSource["clearance"],
    siteSections: g.siteSections,
    pay: g.pay,
    quota: g.quota,
  };
}

/**
 * Grades Fondation à afficher : ceux de la base, tels que le staff les a
 * réglés (hiérarchie, métiers retirés, accès) — l'API ne renvoie que les
 * grades en service, déjà dans l'ordre. Le catalogue figé ne sert que si
 * l'API n'a pas répondu.
 */
function fondationRoleSources(live: LiveGradeValues[]): RoleSource[] {
  return live.length > 0 ? live.map(fromLive) : rpGrades;
}

function buildFondationCategories(live: LiveGradeValues[] = []): FactionRoleCategory[] {
  const byBranch = new Map<string, RoleSource[]>();
  for (const g of fondationRoleSources(live)) {
    if (isHonoraryGradeName(g.name)) continue;
    const list = byBranch.get(g.branch) ?? [];
    list.push(g);
    byBranch.set(g.branch, list);
  }

  const order: RpBranch[] = [
    "omega",
    "direction",
    "securite",
    "scientifique",
    "maintenance",
    "general",
    "classes",
  ];

  const branches: FactionRoleCategory[] = order
    .filter((b) => byBranch.has(b))
    .map((branch) => {
      const meta = BRANCH_META[branch];
      const grades = byBranch.get(branch) ?? [];
      return {
        id: branch,
        label: meta.label,
        summary: meta.summary,
        color: meta.color,
        roles: grades.map((g) => ({
          name: g.name,
          description: g.description,
          missions: g.objectives.length ? g.objectives : undefined,
          clearance: g.clearance,
          siteAccess: g.siteSections.map((s) => SITE_LABELS[s] ?? s),
          pay: g.pay,
          quota: g.quota,
        })),
      };
    });

  const titres: FactionRoleCategory = {
    id: "titres",
    label: "Titres honorifiques",
    summary: redlakesRpRules.honoraryTitles,
    color: "#ca8a04",
    roles: honoraryTitles.map((t) => ({
      name: `${t.emoji} ${t.name}`,
      description: t.description,
    })),
  };

  const securiteIdx = branches.findIndex((b) => b.id === "securite");
  if (securiteIdx >= 0) {
    branches.splice(securiteIdx + 1, 0, titres);
  } else {
    branches.push(titres);
  }

  return branches;
}

/** Catalogue statique des factions hors Site-12 */
const STATIC_CATALOG: Record<string, FactionRoleCategory[]> = {
  aegis: [
    {
      id: "directoire",
      label: "Directoire",
      summary: "Les têtes pensantes de l'AEGIS. Seuls membres à plein temps et salariés ; ils ne viennent jamais sur site. Ils examinent chaque dossier de recrutement.",
      color: "#c0c0c0",
      roles: [
        {
          name: "Président du Directoire",
          description: "Autorité suprême de l'AEGIS. Décide des activations et valide les rapports classifiés.",
          missions: ["Décider", "Activer", "Sanctionner"],
          clearance: 5,
          siteAccess: ["Vue d'ensemble", "Transmissions classifiées"],
          rhythm: "permanent",
        },
        {
          name: "Membre du Directoire",
          description: "Vote les décisions et supervise les opérations entre les sites.",
          missions: ["Voter", "Superviser", "Garantir"],
          clearance: 5,
          siteAccess: ["Direction", "Transmissions classifiées"],
          rhythm: "permanent",
        },
        {
          name: "Secrétaire du Directoire",
          description: "Tient les registres du Directoire et transmet ses ordres d'activation.",
          missions: ["Tenir les registres", "Transmettre les ordres"],
          clearance: 4,
          rhythm: "permanent",
        },
      ],
    },
    {
      id: "inspection",
      label: "Inspection",
      summary: "Le visage public de l'AEGIS au Site-12. Activés pour les audits ; le reste du temps, une vie ordinaire en ville.",
      color: "#9ca3af",
      roles: [
        {
          name: "Inspecteur général",
          description: "Dirige l'Inspection et mène les audits majeurs du Site-12.",
          missions: ["Diriger les audits", "Avertir", "Rendre compte au Directoire"],
          clearance: 4,
          rhythm: "active",
        },
        {
          name: "Inspecteur principal",
          description: "Mène les audits sur le Site-12. L'arme, c'est le rapport.",
          missions: ["Contrôler", "Avertir", "Rédiger les rapports"],
          clearance: 4,
          siteAccess: ["Départements", "Matrice d'accès"],
          rhythm: "active",
        },
        {
          name: "Inspecteur adjoint",
          description: "Assiste les audits et collecte les preuves.",
          missions: ["Enquêter", "Collecter les preuves"],
          clearance: 3,
          siteAccess: ["Départements"],
          rhythm: "active",
        },
      ],
    },
    {
      id: "renseignement",
      label: "Renseignement & analyse",
      summary: "Travaillent depuis la ville, sous une couverture civile : chiffres, flux d'argent, recoupements.",
      color: "#8b93a1",
      roles: [
        {
          name: "Chef du renseignement",
          description: "Coordonne les analystes et le réseau en ville.",
          missions: ["Coordonner", "Recouper", "Alerter le Directoire"],
          clearance: 4,
          rhythm: "active",
        },
        {
          name: "Analyste AEGIS",
          description: "Traite les données et relie les incidents entre eux.",
          missions: ["Analyser", "Archiver"],
          clearance: 3,
          siteAccess: ["Transmissions restreintes"],
          rhythm: "active",
        },
        {
          name: "Auditeur financier",
          description: "Épluche les budgets et les flux d'argent liés à la Fondation, depuis un bureau en ville.",
          missions: ["Éplucher les budgets", "Suivre l'argent"],
          clearance: 3,
          rhythm: "active",
        },
      ],
    },
    {
      id: "cellules",
      label: "Cellules d'application",
      summary: "Dormantes. Réveillées sur ordre du Directoire, jamais permanentes, toujours traumatisantes.",
      color: "#6b7280",
      roles: [
        {
          name: "Commandant de cellule",
          description: "Dirige une intervention AEGIS d'urgence.",
          missions: ["Diriger", "Contenir", "Extraire"],
          clearance: 4,
          siteAccess: ["Sécurité", "Intervention"],
          rhythm: "active",
        },
        {
          name: "Agent d'application",
          description: "Exécute les interventions sous mandat AEGIS.",
          missions: ["Appliquer", "Sécuriser"],
          clearance: 3,
          siteAccess: ["Sécurité"],
          rhythm: "active",
        },
        {
          name: "Agent dormant",
          description: "Vit en ville comme n'importe qui. Peut être réveillé à tout moment pour rejoindre une cellule.",
          missions: ["Mener sa vie", "Répondre à l'activation"],
          clearance: 2,
          rhythm: "active",
        },
      ],
    },
    {
      id: "reseau",
      label: "Réseau en ville",
      summary: "Gardent leur métier en ville et deviennent les yeux et les oreilles de l'AEGIS.",
      color: "#4b5563",
      roles: [
        {
          name: "Agent de liaison",
          description: "Fait passer les messages entre le Directoire et les membres en ville, sans attirer l'attention.",
          missions: ["Transmettre", "Rester discret"],
          clearance: 3,
          rhythm: "active",
        },
        {
          name: "Correspondant",
          description: "Informateur placé en ville (mairie, police, presse) qui rapporte ce qu'il voit.",
          missions: ["Observer", "Rapporter"],
          clearance: 2,
          rhythm: "active",
        },
      ],
    },
  ],

  chaos: [
    {
      id: "commandement",
      label: "Commandement",
      summary: "Direction de l'Insurrection dans la zone REDLAKES.",
      color: "#2d5016",
      roles: [
        {
          name: "Commandant de secteur",
          description: "Coordonne les opérations anti-Fondation.",
          missions: ["Diriger", "Planifier", "Recruter"],
          clearance: 4,
          siteAccess: ["Vue d'ensemble", "Cellules"],
        },
        {
          name: "Officier du Chaos",
          description: "Supervise les cellules et les raids.",
          missions: ["Superviser", "Armer"],
          clearance: 3,
          siteAccess: ["Équipes"],
        },
      ],
    },
    {
      id: "cellules",
      label: "Cellules",
      summary: "Unités autonomes de l'Insurrection.",
      color: "#3d6b1f",
      roles: [
        {
          name: "Chef de cellule Alpha",
          description: "Cellule d'assaut principale.",
          missions: ["Raid", "Libérer des SCP", "Saboter"],
          clearance: 3,
          siteAccess: ["Détention"],
        },
        {
          name: "Chef de cellule Phoenix",
          description: "Spécialisée sabotage et infiltration.",
          missions: ["Infiltrer", "Détruire"],
          clearance: 3,
        },
        {
          name: "Chef de cellule Shadow",
          description: "Renseignement et couverture.",
          missions: ["Espionner", "Désinformer"],
          clearance: 2,
        },
      ],
    },
    {
      id: "combattants",
      label: "Combattants",
      summary: "Troupe principale de l'Insurrection.",
      color: "#4a7c23",
      roles: [
        {
          name: "Vétéran du Chaos",
          description: "Soldat expérimenté, formateur des recrues.",
          missions: ["Combattre", "Former"],
          clearance: 2,
        },
        {
          name: "Soldat",
          description: "Combattant standard de l'Insurrection.",
          missions: ["Patrouiller", "Tenir position"],
          clearance: 1,
        },
        {
          name: "Recrue",
          description: "Nouveau membre en probation.",
          missions: ["Apprendre", "Suivre"],
          clearance: 1,
        },
      ],
    },
  ],

  "main-serpent": [
    {
      id: "hierarchie",
      label: "Hiérarchie occulte",
      summary: "Ordre initiatique de la Main du Serpent.",
      color: "#4a0080",
      roles: [
        {
          name: "Grand Maître",
          description: "Dirigeant suprême des égouts et de la bibliothèque.",
          missions: ["Diriger", "Présider rituels", "Garder les secrets"],
          clearance: 4,
          siteAccess: ["Bases", "Rituels", "Artéfacts"],
        },
        {
          name: "Archimage",
          description: "Maître des sorts et des grimoires.",
          missions: ["Étudier", "Enseigner", "Ritueliser"],
          clearance: 3,
          siteAccess: ["Rituels", "Artéfacts"],
        },
        {
          name: "Initié",
          description: "Membre confirmé ayant passé le Pacte.",
          missions: ["Servir", "Collecter"],
          clearance: 2,
        },
        {
          name: "Acolyte",
          description: "Novice en apprentissage occulte.",
          missions: ["Apprendre", "Patrouiller égouts"],
          clearance: 1,
        },
      ],
    },
    {
      id: "bases",
      label: "Bases & sanctuaires",
      summary: "Lieux de pouvoir sous REDLAKES.",
      color: "#5b0a9e",
      roles: [
        {
          name: "Gardien de la Bibliothèque",
          description: "Protège la Bibliothèque Souterraine et ses textes.",
          missions: ["Garder", "Cataloguer"],
          clearance: 3,
        },
        {
          name: "Prêtre de l'Autel",
          description: "Officie à l'Autel des Ombres.",
          missions: ["Ritueliser", "Purifier"],
          clearance: 3,
        },
        {
          name: "Conservateur de la Crypte",
          description: "Entretien la Crypte Centrale.",
          missions: ["Entretenir", "Conserver artéfacts"],
          clearance: 2,
        },
      ],
    },
    {
      id: "arts",
      label: "Arts interdits",
      summary: "Sorts, rituels et artéfacts.",
      color: "#6b21a8",
      roles: [
        {
          name: "Maître des Sorts",
          description: "Voile des Ombres, Malédiction du Serpent, Invocation Mineure.",
          missions: ["Lancer sorts", "Former acolytes"],
          clearance: 3,
        },
        {
          name: "Maître des Rituels",
          description: "Rituel d'Éveil, Cérémonie du Pacte, Transfert d'Âme.",
          missions: ["Préparer rituels", "Diriger cérémonies"],
          clearance: 4,
        },
      ],
    },
  ],

  goc: [
    {
      id: "commandement",
      label: "Commandement",
      summary: "Direction de la coalition occulte mondiale.",
      color: "#1a3a5c",
      roles: [
        {
          name: "Directeur régional",
          description: "Supervise les opérations GOC en zone REDLAKES.",
          missions: ["Diriger", "Coordonner avec États"],
          clearance: 5,
        },
        {
          name: "Officier de liaison",
          description: "Interface avec la Fondation (tension permanente).",
          missions: ["Négocier", "Surveiller"],
          clearance: 4,
        },
      ],
    },
    {
      id: "unites",
      label: "Unités de frappe",
      summary: "Destruction des anomalies, pas confinement.",
      color: "#234a6e",
      roles: [
        {
          name: "Commandant d'unité",
          description: "Mène les opérations de neutralisation.",
          missions: ["Détruire", "Sécuriser zone"],
          clearance: 4,
        },
        {
          name: "Soldat GOC",
          description: "Combattant anti-anomalie.",
          missions: ["Engager", "Extraire"],
          clearance: 2,
        },
        {
          name: "Technicien PSYCHE",
          description: "Support anti-mémétique et décontamination.",
          missions: ["Décontaminer", "Analyser"],
          clearance: 3,
        },
      ],
    },
  ],

  gouvernement: [
    {
      id: "administration",
      label: "Mairie & administration",
      summary: "Gouvernement municipal de REDLAKES (États-Unis).",
      color: "#1e3a5f",
      roles: [
        {
          name: "Maire de REDLAKES",
          description: "Élu municipal — autorité civile suprême de la ville.",
          missions: ["Décider", "Financer", "Représenter"],
          clearance: 4,
          siteAccess: ["Direction", "Secrétariat"],
        },
        {
          name: "Adjoint au maire",
          description: "Remplace le maire et suit les dossiers qu'il lui confie.",
          missions: ["Remplacer le maire", "Suivre les dossiers", "Représenter"],
          clearance: 3,
        },
        {
          name: "Directeur général des services",
          description: "Directeur administratif de la mairie — coordination des services.",
          missions: ["Organiser", "Communiquer", "Superviser"],
          clearance: 3,
          siteAccess: ["Secrétariat", "Services"],
        },
      ],
    },
    {
      id: "justice",
      label: "Justice",
      summary: "Tribunal de RedLakes : juger, poursuivre, exécuter les décisions.",
      color: "#4c3a6f",
      roles: [
        {
          name: "Juge",
          description: "Préside les audiences et rend les jugements au tribunal de RedLakes.",
          missions: ["Présider les audiences", "Juger", "Délivrer les mandats"],
          clearance: 3,
        },
        {
          name: "Procureur",
          description: "Engage les poursuites et représente l'accusation au tribunal.",
          missions: ["Poursuivre", "Requérir", "Diriger les enquêtes avec la police"],
          clearance: 3,
        },
        {
          name: "Huissier",
          description: "Signifie les décisions de justice et procède aux saisies.",
          missions: ["Signifier", "Saisir", "Constater"],
          clearance: 2,
        },
        {
          name: "Greffier",
          description: "Tient les dossiers du tribunal et assiste le juge en audience.",
          missions: ["Tenir les dossiers", "Assister le juge", "Rédiger les actes"],
          clearance: 2,
        },
      ],
    },
    {
      id: "conseil",
      label: "Conseil & dossiers",
      summary: "Élus et agents qui suivent les décisions et les dossiers de la ville.",
      color: "#2d4a6f",
      roles: [
        {
          name: "Conseiller municipal",
          description: "Élu au conseil municipal : vote le budget et les décisions de la ville.",
          missions: ["Voter", "Conseiller le maire", "Représenter un quartier"],
          clearance: 3,
        },
        {
          name: "Attaché administratif",
          description: "Gestion des dossiers et autorisations civiles.",
          missions: ["Traiter dossiers", "Autoriser"],
          clearance: 2,
        },
      ],
    },
    {
      id: "services",
      label: "Services publics",
      summary: "Personnel municipal de soutien.",
      color: "#3d5a80",
      roles: [
        {
          name: "Employé municipal",
          description: "Accueil, logistique, maintenance civile.",
          missions: ["Accueillir", "Distribuer"],
          clearance: 1,
        },
      ],
    },
  ],

  police: [
    {
      id: "commandement",
      label: "Commandement",
      summary: "Direction de la police de Redlakes, de Millbrook et de Pine Hollow.",
      color: "#2563eb",
      roles: [
        {
          name: "Chef de la police",
          aliases: ["Chief of Police"],
          description: "Dirige la police et rend des comptes au maire.",
          missions: ["Diriger", "Fixer les priorités", "Rendre des comptes au maire"],
        },
        {
          name: "Chef adjoint",
          aliases: ["Deputy Chief"],
          description: "Remplace le chef et s'occupe du personnel et de la discipline.",
          missions: ["Remplacer le chef", "Gérer le personnel", "Faire respecter la discipline"],
        },
        {
          name: "Capitaine",
          aliases: ["Captain"],
          description: "Commande les patrouilles ou les enquêtes.",
          missions: ["Commander une division", "Organiser les effectifs"],
        },
      ],
    },
    {
      id: "encadrement",
      label: "Encadrement",
      summary: "Organise les services et tient les postes de Millbrook et de Pine Hollow.",
      color: "#3b82f6",
      roles: [
        {
          name: "Lieutenant",
          description: "Chef d'équipe de service : organise les patrouilles.",
          missions: ["Organiser le service", "Répartir les patrouilles"],
        },
        {
          name: "Sergent",
          aliases: ["Sergeant"],
          description: "Encadre les agents sur le terrain ; responsable d'un poste de village.",
          missions: ["Encadrer les agents", "Tenir un poste de village"],
        },
      ],
    },
    {
      id: "enquetes",
      label: "Enquêtes",
      summary: "Brigade des enquêtes : crimes, délits et scènes de crime.",
      color: "#1e40af",
      roles: [
        {
          name: "Inspecteur principal",
          description: "Dirige la brigade des enquêtes et répartit les dossiers.",
          missions: ["Diriger la brigade", "Répartir les dossiers", "Valider les enquêtes"],
        },
        {
          name: "Inspecteur",
          aliases: ["Detective"],
          description: "Mène les enquêtes criminelles.",
          missions: ["Enquêter", "Interroger", "Rédiger les rapports"],
        },
        {
          name: "Enquêteur",
          aliases: ["Investigator"],
          description: "Assiste les inspecteurs : témoignages, recoupements, filatures.",
          missions: ["Recueillir les témoignages", "Recouper", "Filer un suspect"],
        },
        {
          name: "Technicien de scène de crime",
          description: "Relève les indices et photographie les scènes de crime.",
          missions: ["Relever les indices", "Photographier", "Analyser"],
        },
      ],
    },
    {
      id: "intervention",
      label: "Unité d'intervention",
      summary: "Opérations à risque : prises d'otages, forcenés, arrestations dangereuses.",
      color: "#1e3a8a",
      roles: [
        {
          name: "Chef d'unité d'intervention",
          description: "Dirige l'unité d'intervention lors des opérations à risque.",
          missions: ["Planifier l'assaut", "Commander l'unité", "Négocier"],
        },
        {
          name: "Agent d'intervention",
          description: "Intervient sur les prises d'otages, forcenés et arrestations à risque.",
          missions: ["Intervenir", "Sécuriser", "Interpeller"],
        },
      ],
    },
    {
      id: "terrain",
      label: "Terrain",
      summary: "Patrouilles et interventions, en ville comme dans les villages.",
      color: "#1d4ed8",
      roles: [
        {
          name: "Caporal",
          aliases: ["Corporal"],
          description: "Agent expérimenté qui forme les nouveaux.",
          missions: ["Former les recrues", "Patrouiller"],
        },
        {
          name: "Agent de police",
          aliases: ["Police Officer"],
          description: "Patrouille, intervient et verbalise.",
          missions: ["Patrouiller", "Intervenir", "Verbaliser"],
        },
        {
          name: "Motard de la police",
          description: "Surveille la circulation et poursuit les véhicules en fuite.",
          missions: ["Contrôler la route", "Poursuivre", "Escorter"],
        },
        {
          name: "Maître-chien",
          description: "Patrouille avec un chien : recherches, stupéfiants, pistage.",
          missions: ["Rechercher", "Détecter les stupéfiants", "Pister"],
        },
        {
          name: "Agent stagiaire",
          aliases: ["Deputy", "Probationary Officer"],
          description: "Nouvelle recrue : patrouille toujours avec un caporal.",
          missions: ["Apprendre le métier", "Patrouiller accompagné"],
        },
      ],
    },
    {
      id: "services",
      label: "Services",
      summary: "Postes au service des agents.",
      color: "#60a5fa",
      roles: [
        {
          name: "Opérateur 911",
          aliases: ["Dispatcher"],
          description: "Répond aux appels d'urgence et envoie les agents par radio.",
          missions: ["Répondre au 911", "Envoyer les agents"],
        },
        {
          name: "Agent de détention",
          description: "Surveille les cellules du commissariat et les transferts.",
          missions: ["Garder les cellules", "Fouiller", "Escorter les transferts"],
        },
      ],
    },
  ],

  civil: [
    {
      id: "citoyens",
      label: "Citoyens & vie quotidienne",
      summary: "Population civile de REDLAKES.",
      color: "#22c55e",
      roles: [
        { name: "Citoyen REDLAKES", description: "Résident standard de la ville.", missions: ["Vivre", "Travailler", "Interagir"], clearance: 1 },
        { name: "Nouvel arrivant", description: "Vient de s'installer à RedLakes et cherche sa place.", missions: ["S'installer", "Trouver un emploi"], clearance: 1 },
        { name: "Étudiant / Stagiaire", description: "Étudie ou fait ses premiers pas dans un métier.", missions: ["Apprendre", "Se former"], clearance: 1 },
        { name: "Enseignant", description: "Fait cours à l'école de RedLakes.", missions: ["Enseigner", "Encadrer les élèves"], clearance: 1 },
      ],
    },
    {
      id: "urgences",
      label: "Urgences & santé",
      summary: "Hôpital, pharmacie et pompiers.",
      color: "#ef4444",
      roles: [
        { name: "Directeur hôpital", description: "Dirige l'hôpital de RedLakes et son personnel.", missions: ["Diriger", "Organiser les gardes"], clearance: 1 },
        { name: "Médecin urgentiste", description: "Soigne les blessés aux urgences.", missions: ["Diagnostiquer", "Soigner", "Opérer"], clearance: 1 },
        { name: "Infirmier", description: "Soigne et suit les patients à l'hôpital.", missions: ["Soigner", "Surveiller"], clearance: 1 },
        { name: "Ambulancier", description: "Premiers secours et transport médical.", missions: ["Secourir", "Stabiliser", "Transporter"], clearance: 1 },
        { name: "Pharmacien", description: "Délivre les médicaments et conseille les patients.", missions: ["Délivrer", "Conseiller"], clearance: 1 },
        { name: "Capitaine des pompiers", description: "Commande la caserne et dirige les interventions.", missions: ["Commander", "Organiser la caserne"], clearance: 1 },
        { name: "Pompier", description: "Lutte contre les incendies et porte secours lors des accidents.", missions: ["Éteindre", "Désincarcérer", "Secourir"], clearance: 1 },
      ],
    },
    {
      id: "metiers",
      label: "Métiers & commerces",
      summary: "Économie locale : professions libérales, commerces et artisans.",
      color: "#f59e0b",
      roles: [
        { name: "Propriétaire / Patron", description: "Commerce, bar, entreprise locale — ping 📢 Réunion PATRON.", missions: ["Gérer", "Employer", "Négocier"], clearance: 1 },
        { name: "Avocat", description: "Conseille et défend ses clients, au cabinet comme au tribunal.", missions: ["Conseiller", "Défendre", "Plaider"], clearance: 1 },
        { name: "Banquier", description: "Gère les comptes, les prêts et la sécurité de la banque.", missions: ["Gérer les comptes", "Accorder les prêts"], clearance: 1 },
        { name: "Agent immobilier", description: "Vend et loue les maisons, appartements et locaux de la ville.", missions: ["Vendre", "Louer", "Faire visiter"], clearance: 1 },
        { name: "Restaurateur", description: "Tient un restaurant ou un diner de la ville.", missions: ["Cuisiner", "Servir", "Gérer la salle"], clearance: 1 },
        { name: "Mécanicien", description: "Répare et entretient les véhicules au garage.", missions: ["Réparer", "Dépanner"], clearance: 1 },
        { name: "Employé commerce", description: "Travaille dans une boutique de la ville.", missions: ["Vendre", "Ranger"], clearance: 1 },
        { name: "Employé bar & loisirs", description: "Travaille au bar, au club ou dans les loisirs.", missions: ["Servir", "Animer"], clearance: 1 },
        { name: "Chauffeur / Transit", description: "Taxi, bus ou livraisons à travers la ville.", missions: ["Conduire", "Livrer"], clearance: 1 },
      ],
    },
    {
      id: "medias",
      label: "Médias",
      summary: "Presse locale.",
      color: "#eab308",
      roles: [
        { name: "Rédacteur / Médias", description: "Dirige la rédaction et choisit ce qui est publié.", missions: ["Diriger la rédaction", "Publier"], clearance: 1 },
        { name: "Journaliste", description: "Presse locale — ping 📢 Réunion MÉDIAS.", missions: ["Enquêter", "Publier"], clearance: 1 },
      ],
    },
    {
      id: "ville-villages",
      label: "Ville & villages",
      summary: "Entretien de la ville, forêts et fermes de Millbrook et Pine Hollow.",
      color: "#16a34a",
      roles: [
        { name: "Technicien municipal", description: "Entretient les réseaux et équipements de la ville.", missions: ["Réparer", "Entretenir"], clearance: 1 },
        { name: "Ouvrier municipal", description: "Travaux de voirie et d'entretien.", missions: ["Construire", "Nettoyer"], clearance: 1 },
        { name: "Garde forestier", description: "Surveille les forêts et les lacs autour de Millbrook et Pine Hollow.", missions: ["Surveiller", "Secourir", "Verbaliser"], clearance: 1 },
        { name: "Agriculteur", description: "Exploite une ferme dans les villages autour de RedLakes.", missions: ["Cultiver", "Élever", "Vendre"], clearance: 1 },
      ],
    },
  ],

  crime: [
    {
      id: "global",
      label: "Grades globaux",
      summary: redlakesRpRules.illegalOrgs,
      color: "#374151",
      roles: [
        {
          name: "Membre de gang",
          description: "Soldat de rue — gang local.",
          missions: ["Patrouiller", "Protéger le territoire"],
        },
        {
          name: "Chef de gang",
          description: "Chef de gang.",
          missions: ["Diriger", "Recruter"],
        },
        {
          name: "Associé de la mafia",
          description: "Membre d'une famille criminelle.",
          missions: ["Exécuter", "Rapporter"],
        },
        {
          name: "Parrain de la mafia",
          description: "Parrain / chef de famille.",
          missions: ["Décider", "Négocier"],
        },
        {
          name: "Membre du club de motards",
          description: "Membre d'un motorcycle club.",
          missions: ["Patrouiller", "Défendre le clubhouse"],
        },
        {
          name: "Président du club de motards",
          description: "Président du club.",
          missions: ["Diriger", "Représenter"],
        },
        {
          name: "Passeur",
          description: "Convoyeur / distributeur.",
          missions: ["Distribuer", "Surveiller"],
        },
        {
          name: "Chef de cartel",
          description: "Chef de réseau.",
          missions: ["Organiser", "Éliminer la concurrence"],
        },
        {
          name: "Criminel indépendant",
          description: "Hors structure — solo ou petit groupe.",
          missions: ["Survivre", "Improviser"],
        },
      ],
    },
    {
      id: "reunions",
      label: "Convocations",
      summary: "Ping Discord mentionnable pour réunions illégales.",
      color: "#4b5563",
      roles: [
        {
          name: "📢 Réunion CRIME",
          description: "Mention @ pour convoquer le crime organisé.",
          missions: ["Convoquer", "Coordonner"],
        },
      ],
    },
  ],
};

function normalizeRoleName(name: string) {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/**
 * Grades en base d'une faction hors Site-12 (noms, ordre, salaires réglés par
 * le staff ou le chef) habillés du texte du catalogue quand le nom — ou un
 * ancien nom — correspond. Un grade sans texte connu va dans « Autres grades ».
 * Les factions de la ville n'affichent ni habilitation ni accès au Site-12.
 */
function buildFromLive(factionId: string, live: LiveGradeValues[]): FactionRoleCategory[] {
  const catalog = STATIC_CATALOG[factionId] ?? [];
  const known = new Map<string, { category: FactionRoleCategory; role: FactionRoleEntry }>();
  for (const category of catalog) {
    for (const role of category.roles) {
      for (const name of [role.name, ...(role.aliases ?? [])]) {
        known.set(normalizeRoleName(name), { category, role });
      }
    }
  }

  const city = isCityFaction(factionId);
  const groups = new Map<string, FactionRoleCategory>();
  const others: FactionRoleEntry[] = [];
  for (const grade of live) {
    const match = known.get(normalizeRoleName(grade.name));
    const entry: FactionRoleEntry = {
      name: grade.name,
      description: grade.description || match?.role.description || "",
      missions: grade.objectives.length ? grade.objectives : match?.role.missions,
      clearance: city ? undefined : fromLive(grade).clearance,
      siteAccess: city
        ? undefined
        : grade.siteSections.length
          ? grade.siteSections.map((s) => SITE_LABELS[s] ?? s)
          : match?.role.siteAccess,
      pay: grade.pay,
      quota: grade.quota,
      rhythm: match?.role.rhythm,
    };
    if (!match) {
      others.push(entry);
      continue;
    }
    const group = groups.get(match.category.id) ?? { ...match.category, roles: [] };
    group.roles.push(entry);
    groups.set(match.category.id, group);
  }

  const categories = catalog
    .map((c) => groups.get(c.id))
    .filter((c): c is FactionRoleCategory => Boolean(c));
  if (others.length) {
    categories.push({
      id: "autres",
      label: categories.length ? "Autres grades" : "Hiérarchie",
      summary: "",
      color: catalog[0]?.color ?? "#9ca3af",
      roles: others,
    });
  }
  return categories;
}

/**
 * liveGrades : pour la Fondation, tous les grades en base ; pour une autre
 * faction, ses propres grades (voir gradesForFaction). Sans réponse de l'API,
 * on retombe sur le catalogue figé.
 */
export function getFactionRoleCategories(
  factionId: string,
  liveGrades: LiveGradeValues[] = [],
): FactionRoleCategory[] {
  if (factionId === "fondation") return buildFondationCategories(liveGrades);
  if (liveGrades.length) return buildFromLive(factionId, liveGrades);
  return STATIC_CATALOG[factionId] ?? [];
}

export function getAllFactionRoleCategories(
  liveGrades: LiveGradeValues[] = [],
): Record<string, FactionRoleCategory[]> {
  const out: Record<string, FactionRoleCategory[]> = {
    fondation: buildFondationCategories(liveGrades),
  };
  for (const [id, cats] of Object.entries(STATIC_CATALOG)) {
    out[id] = cats;
  }
  return out;
}
