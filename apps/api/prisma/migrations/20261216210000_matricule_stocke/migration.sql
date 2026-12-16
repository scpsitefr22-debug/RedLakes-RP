-- Matricule RP stocké (décision du fondateur, 16/12/2026) : à la Fondation, le
-- personnel est désigné, payé et listé par son matricule. Il était jusqu'ici
-- déduit de l'UUID Minecraft, ce qui donnait des valeurs absurdes pour les
-- comptes sans vrai UUID. Il est désormais attribué une fois (S12-0001…),
-- ne change plus ensuite, et reste modifiable par le staff.
-- Ajoute une colonne et une séquence ; ne supprime ni ne modifie rien d'autre.

ALTER TABLE "Player" ADD COLUMN "matricule" TEXT;
CREATE UNIQUE INDEX "Player_matricule_key" ON "Player"("matricule");

CREATE SEQUENCE IF NOT EXISTS "player_matricule_seq" START 1;

-- Membres actuels de la Fondation : numérotés par ancienneté.
WITH fondation AS (
  SELECT p.id, row_number() OVER (ORDER BY p.seniority, p."createdAt", p.id) AS n
  FROM "Player" p
  LEFT JOIN "Faction" f ON f.id = p."factionId"
  WHERE f.slug = 'fondation' OR (p."factionId" IS NULL AND p.faction ILIKE '%fondation%')
)
UPDATE "Player" p
SET "matricule" = 'S12-' || lpad(fondation.n::text, 4, '0')
FROM fondation
WHERE p.id = fondation.id;

-- La séquence reprend après le dernier numéro attribué.
SELECT setval(
  '"player_matricule_seq"',
  GREATEST((SELECT count(*) FROM "Player" WHERE "matricule" IS NOT NULL), 1),
  (SELECT count(*) FROM "Player" WHERE "matricule" IS NOT NULL) > 0
);
