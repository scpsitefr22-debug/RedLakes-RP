/**
 * Matricule RP : enregistré en base (S12-0001…), attribué à la création du
 * compte et conservé à la liaison Discord/Minecraft ; l'API le renvoie dans
 * le champ « matricule ». Affiché pour la Fondation seulement : la ville ne
 * connaît pas la Fondation et garde les noms.
 */

/** La Fondation vit sous matricule ; la ville et les autres gardent leur nom. */
export function isFoundationFaction(faction: string | null | undefined): boolean {
  return /fondation/i.test(faction ?? "");
}
