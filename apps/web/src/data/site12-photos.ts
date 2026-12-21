/**
 * Clichés du Site-12, pris en jeu (F2) puis recadrés et étalonnés
 * (public/site12/*.webp). Seulement la Fondation : la ville ne sait rien du
 * site, et la carte reste hors RP (jamais ici).
 *
 * Pour en ajouter : légender la capture (scripts/legender-captures.py), la
 * traiter en 1600×900 WebP dans public/site12/, puis l'inscrire ici.
 */

export interface Site12Photo {
  id: string;
  /** Référence d'archive affichée sous l'image. */
  ref: string;
  titre: string;
  zone: string;
  /** Slug de département (departments.slug) qu'illustre ce cliché. */
  departement?: "direction" | "securite" | "recherche" | "maintenance" | "general";
}

export const SITE12_PHOTOS: Site12Photo[] = [
  // S12-PH-001 « La base vue de l'extérieur » (id « exterieur ») : en attente d'une capture de jour,
  // sans le ciel étoilé du pack de ressources. Les pages l'affichent dès qu'elle est réinscrite ici.
  { id: "gate-a-ascenseur", ref: "S12-PH-002", titre: "Gate A : ascenseurs et tunnel d'accès", zone: "Surface → Site-12" },
  { id: "gate-a", ref: "S12-PH-003", titre: "Gate A, hall de réception", zone: "Zone d'entrée" },
  { id: "couloir-entree", ref: "S12-PH-004", titre: "Couloir de la zone d'entrée", zone: "Zone d'entrée", departement: "general" },
  { id: "salle-du-conseil", ref: "S12-PH-005", titre: "Salle du Conseil", zone: "Direction", departement: "direction" },
  { id: "bureau-o1", ref: "S12-PH-006", titre: "Bureau de l'O-1", zone: "Direction" },
  { id: "briefing", ref: "S12-PH-007", titre: "Salle de briefing", zone: "Confinement", departement: "securite" },
  { id: "scp-718", ref: "S12-PH-008", titre: "Porte de la cellule de SCP-718", zone: "Confinement" },
  { id: "sas-cellule", ref: "S12-PH-009", titre: "Sas d'une cellule de confinement", zone: "Confinement" },
  { id: "cellule", ref: "S12-PH-010", titre: "Cellule de confinement", zone: "Confinement" },
  { id: "cellule-observation", ref: "S12-PH-011", titre: "Poste d'observation d'une cellule", zone: "Confinement" },
  { id: "zone-classe-d", ref: "S12-PH-012", titre: "Quartier des Classe D", zone: "Zone Classe D" },
  { id: "couloir-scientifique", ref: "S12-PH-013", titre: "Couloir de la zone scientifique", zone: "Zone scientifique" },
  { id: "bureau-scientifique", ref: "S12-PH-014", titre: "Bureau d'un chercheur", zone: "Zone scientifique", departement: "recherche" },
  { id: "salle-de-test", ref: "S12-PH-015", titre: "Salle de test", zone: "Zone scientifique" },
];

export function photoSrc(p: Site12Photo) {
  return `/site12/${p.id}.webp`;
}

export function photoById(id: string) {
  return SITE12_PHOTOS.find((p) => p.id === id);
}

export function photoForDepartment(slug: string) {
  return SITE12_PHOTOS.find((p) => p.departement === slug);
}
