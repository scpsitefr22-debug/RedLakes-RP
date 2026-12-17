-- Matricule « S12-CODE-NNNN » (décisions du fondateur, 17/12/2026) :
--  * NNNN est le numéro personnel, attribué à la création du personnage et
--    gardé toute sa vie, mutations comprises ;
--  * un numéro n'est JAMAIS réattribué : chaque numéro émis est inscrit dans
--    "MatriculeEmis", table qu'aucun code ne vide (ni suppression de compte,
--    ni correction staff) ;
--  * CODE (SEC, SCI, MAI, GEN, DIR, O5, CD) n'est pas stocké : l'API le
--    déduit du grade et du département actuels.
-- Les numéros déjà attribués hier (S12-0001…) sont conservés tels quels.

CREATE TABLE "MatriculeEmis" (
  "numero" INTEGER NOT NULL,
  "emisLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MatriculeEmis_pkey" PRIMARY KEY ("numero")
);

ALTER TABLE "Player" ADD COLUMN "matriculeNumero" INTEGER;

-- Reprise des numéros déjà attribués (S12-0003 -> 3).
UPDATE "Player"
SET "matriculeNumero" = substring("matricule" from '([0-9]+)$')::integer
WHERE "matricule" ~ '[0-9]+$';

INSERT INTO "MatriculeEmis" ("numero")
SELECT "matriculeNumero" FROM "Player" WHERE "matriculeNumero" IS NOT NULL
ON CONFLICT DO NOTHING;

-- Émet un numéro jamais utilisé, tiré au hasard entre 1000 et 9999.
CREATE OR REPLACE FUNCTION emettre_matricule() RETURNS integer
LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  n integer;
BEGIN
  FOR i IN 1..500 LOOP
    n := 1000 + floor(random() * 9000)::integer;
    BEGIN
      INSERT INTO "MatriculeEmis" ("numero") VALUES (n);
      RETURN n;
    EXCEPTION WHEN unique_violation THEN
      -- déjà émis : on retire au sort
    END;
  END LOOP;
  RAISE EXCEPTION 'Aucun numéro de matricule disponible';
END;
$$;

UPDATE "Player" SET "matriculeNumero" = emettre_matricule() WHERE "matriculeNumero" IS NULL;

ALTER TABLE "Player" ALTER COLUMN "matriculeNumero" SET DEFAULT emettre_matricule();
CREATE UNIQUE INDEX "Player_matriculeNumero_key" ON "Player"("matriculeNumero");

-- L'ancienne colonne texte et son compteur sont remplacés (numéros repris ci-dessus).
DROP INDEX IF EXISTS "Player_matricule_key";
ALTER TABLE "Player" DROP COLUMN "matricule";
DROP SEQUENCE IF EXISTS "player_matricule_seq";
