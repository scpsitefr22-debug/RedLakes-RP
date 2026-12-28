-- Titres au féminin (Directrice, Chercheuse...), choisis à la création du personnage
ALTER TABLE "Player" ADD COLUMN "titreFeminin" BOOLEAN NOT NULL DEFAULT false;
