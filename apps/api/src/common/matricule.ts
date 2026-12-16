/**
 * Matricule RP du personnel de la Fondation : 6 derniers caracteres de
 * l'UUID Minecraft, en majuscules (meme regle que le site, lib/matricule.ts).
 * L'UUID complet n'est jamais renvoye par les routes publiques.
 */
export function matriculeFromUuid(uuid: string | null | undefined): string | null {
  const clean = (uuid ?? '').replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase();
  return clean.length === 6 ? clean : null;
}
