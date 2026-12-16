-- Matricule attribué dès la création du compte (décision du fondateur,
-- 16/12/2026), quelle que soit la faction, et conservé quand le joueur lie
-- ensuite Discord ou Minecraft : la liaison ne crée pas de nouveau personnage.
-- La base l'attribue elle-même (valeur par défaut), donc tous les chemins de
-- création (site, serveur Minecraft, bot) sont couverts.
-- Ne modifie aucun matricule déjà attribué.

-- Personnages restants (hors Fondation) : numérotés à la suite, par ancienneté.
WITH restants AS (
  SELECT id, row_number() OVER (ORDER BY seniority, "createdAt", id) AS n
  FROM "Player"
  WHERE "matricule" IS NULL
)
UPDATE "Player" p
SET "matricule" = 'S12-' || lpad(
  ((SELECT count(*) FROM "Player" WHERE "matricule" IS NOT NULL) + restants.n)::text, 4, '0')
FROM restants
WHERE p.id = restants.id;

SELECT setval(
  '"player_matricule_seq"',
  GREATEST((SELECT count(*) FROM "Player" WHERE "matricule" IS NOT NULL), 1),
  (SELECT count(*) FROM "Player" WHERE "matricule" IS NOT NULL) > 0
);

ALTER TABLE "Player"
  ALTER COLUMN "matricule"
  SET DEFAULT ('S12-' || lpad(nextval('"player_matricule_seq"')::text, 4, '0'));
