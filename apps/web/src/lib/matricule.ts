/**
 * Matricule affiché d'un membre du personnel : pour l'instant dérivé des
 * 6 derniers caractères de son identifiant Minecraft (comme sur la carte
 * d'accès du tableau de bord). Un vrai matricule enregistré viendra plus
 * tard ; tout l'affichage passe par cette fonction pour n'avoir qu'un
 * endroit à changer ce jour-là.
 */
export function matriculeFromUuid(uuid: string | null | undefined): string | null {
  const clean = (uuid ?? "").replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase();
  return clean.length === 6 ? clean : null;
}

/** La Fondation vit sous matricule ; la ville et les autres gardent leur nom. */
export function isFoundationFaction(faction: string | null | undefined): boolean {
  return /fondation/i.test(faction ?? "");
}
