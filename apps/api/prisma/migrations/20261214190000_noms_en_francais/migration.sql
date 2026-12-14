-- Plus aucun nom anglais côté RP (décision du fondateur, 14/12/2026).
-- Migration de DONNÉES uniquement : renomme des textes, ne supprime rien.
-- Sans effet sur une base où un ancien nom n'existe pas (rejouable sans risque).
-- Les noms sont recopiés en clair dans plusieurs tables (fiche joueur,
-- personnages, historiques…) : tout est renommé ensemble, dans la même
-- transaction, pour que rien ne se décale.

BEGIN;

CREATE TEMP TABLE _noms (ancien text PRIMARY KEY, nouveau text NOT NULL);

INSERT INTO _noms (ancien, nouveau) VALUES
  -- Grades
  ('Class - S', 'Classe S'),
  ('Class - B', 'Classe B'),
  ('Class - D', 'Classe D'),
  ('Cartel Boss', 'Chef de cartel'),
  ('Cartel Runner', 'Passeur'),
  ('Gang Boss', 'Chef de gang'),
  ('Gang Member', 'Membre de gang'),
  ('Mafia Associate', 'Associé de la mafia'),
  ('Mafia Don', 'Parrain de la mafia'),
  ('MC Member', 'Membre du club de motards'),
  ('MC President', 'Président du club de motards'),
  ('City Manager', 'Directeur général des services'),
  ('Chief of Police', 'Chef de la police'),
  ('Deputy', 'Agent stagiaire'),
  ('Investigator', 'Enquêteur'),
  ('Paramedic / EMT', 'Ambulancier'),
  ('Detective', 'Inspecteur'),
  ('Police Officer', 'Agent de police'),
  -- Factions et départements
  ('REDLAKES Police Department', 'Police de RedLakes'),
  ('Global Occult Coalition', 'Coalition Occulte Mondiale'),
  -- Équipes
  ('TEAM ELITE : 01', 'EQUIPE ELITE : 01'),
  ('TEAM ELITE : 02', 'EQUIPE ELITE : 02'),
  ('TEAM GARDE : 01', 'EQUIPE GARDE : 01'),
  ('TEAM GARDE : 02', 'EQUIPE GARDE : 02'),
  ('TEAM GARDE : 03', 'EQUIPE GARDE : 03'),
  ('TEAM GARDE : 04', 'EQUIPE GARDE : 04'),
  ('TEAM MOBILE : 01', 'EQUIPE MOBILE : 01'),
  ('TEAM MOBILE : 02', 'EQUIPE MOBILE : 02'),
  ('TEAM MOBILE : 03', 'EQUIPE MOBILE : 03'),
  ('TEAM NORMAL : 01', 'EQUIPE NORMALE : 01'),
  ('TEAM NORMAL : 02', 'EQUIPE NORMALE : 02'),
  ('TEAM NORMAL : 03', 'EQUIPE NORMALE : 03'),
  ('TEAM NORMAL : 04', 'EQUIPE NORMALE : 04'),
  ('TEAM PRESTIGE : 01', 'EQUIPE PRESTIGE : 01'),
  ('TEAM PRESTIGE : 02', 'EQUIPE PRESTIGE : 02'),
  ('TEAM PRESTIGE : 03', 'EQUIPE PRESTIGE : 03'),
  ('FIM Alpha-1 « Red Right Hand »', 'FIM Alpha-1 « Main Droite Rouge »'),
  ('FIM Beta-7 « Maz Hatters »', 'FIM Beta-7 « Chapeliers Fous »'),
  ('FIM Epsilon-11 « Nine Tailed Fox »', 'FIM Epsilon-11 « Renard à Neuf Queues »'),
  ('FIM Nu-7 « Hammer Down »', 'FIM Nu-7 « Marteau-Pilon »'),
  ('FIM Zeta-9 « Mole Rats »', 'FIM Zeta-9 « Rats-Taupes »'),
  -- Domaines (listes d'affichage des grades et départements)
  ('Nuke', 'Arme nucléaire'),
  ('Class-D / B / S', 'Classe D / B / S');

-- Noms propres
UPDATE "Grade" t SET "name" = n.nouveau FROM _noms n WHERE t."name" = n.ancien;
UPDATE "Faction" t SET "name" = n.nouveau FROM _noms n WHERE t."name" = n.ancien;
UPDATE "Department" t SET "name" = n.nouveau FROM _noms n WHERE t."name" = n.ancien;
UPDATE "Team" t SET "name" = n.nouveau FROM _noms n WHERE t."name" = n.ancien;

-- Copies en clair
UPDATE "Player" t SET "grade" = n.nouveau FROM _noms n WHERE t."grade" = n.ancien;
UPDATE "Player" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "Player" t SET "teamName" = n.nouveau FROM _noms n WHERE t."teamName" = n.ancien;
UPDATE "Department" t SET "directorGradeName" = n.nouveau FROM _noms n WHERE t."directorGradeName" = n.ancien;
UPDATE "Character" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "CharacterRevision" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "GalleryAsset" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "MapLocation" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "MapLocationRevision" t SET "faction" = n.nouveau FROM _noms n WHERE t."faction" = n.ancien;
UPDATE "PlayerAssignment" t SET "role" = n.nouveau FROM _noms n WHERE t."role" = n.ancien;
UPDATE "IncidentReport" t SET "authorRole" = n.nouveau FROM _noms n WHERE t."authorRole" = n.ancien;
UPDATE "IncidentReport" t SET "validatorRole" = n.nouveau FROM _noms n WHERE t."validatorRole" = n.ancien;
UPDATE "RpEventAssignment" t SET "roleLabel" = n.nouveau FROM _noms n WHERE t."roleLabel" = n.ancien;

-- Listes (ordre conservé)
UPDATE "Grade" t SET "objectives" = ARRAY(
  SELECT COALESCE(n.nouveau, e) FROM unnest(t."objectives") WITH ORDINALITY AS u(e, i)
  LEFT JOIN _noms n ON n.ancien = e ORDER BY i)
WHERE t."objectives" && (SELECT array_agg(ancien) FROM _noms);

UPDATE "Grade" t SET "utilities" = ARRAY(
  SELECT COALESCE(n.nouveau, e) FROM unnest(t."utilities") WITH ORDINALITY AS u(e, i)
  LEFT JOIN _noms n ON n.ancien = e ORDER BY i)
WHERE t."utilities" && (SELECT array_agg(ancien) FROM _noms);

UPDATE "Department" t SET "utilities" = ARRAY(
  SELECT COALESCE(n.nouveau, e) FROM unnest(t."utilities") WITH ORDINALITY AS u(e, i)
  LEFT JOIN _noms n ON n.ancien = e ORDER BY i)
WHERE t."utilities" && (SELECT array_agg(ancien) FROM _noms);

UPDATE "Department" t SET "objectives" = ARRAY(
  SELECT COALESCE(n.nouveau, e) FROM unnest(t."objectives") WITH ORDINALITY AS u(e, i)
  LEFT JOIN _noms n ON n.ancien = e ORDER BY i)
WHERE t."objectives" && (SELECT array_agg(ancien) FROM _noms);

UPDATE "Department" t SET "leadership" = ARRAY(
  SELECT COALESCE(n.nouveau, e) FROM unnest(t."leadership") WITH ORDINALITY AS u(e, i)
  LEFT JOIN _noms n ON n.ancien = e ORDER BY i)
WHERE t."leadership" && (SELECT array_agg(ancien) FROM _noms);

-- Devises et descriptions de factions (déjà corrigées en production le
-- 14/12 ; ces lignes ne servent qu'aux autres bases, ancien texte exact).
UPDATE "Faction" SET "tagline" = 'Protéger et servir.' WHERE "tagline" = 'To protect and serve.';
UPDATE "Faction" SET "tagline" = 'Grades communs — ton histoire, ton gang.' WHERE "tagline" = 'Grades globaux — ton lore, ton gang.';
UPDATE "Faction" SET "objectives" = array_replace("objectives", 'Développer son lore', 'Développer son histoire');
UPDATE "Faction" SET "description" = replace("description", '(gang, mafia, MC, cartel)', '(gang, mafia, club de motards, cartel)');
UPDATE "Faction" SET "description" = 'Forces de l''ordre municipales de RedLakes (États-Unis). Patrouilles, enquêtes et maintien de l''ordre en ville. La base militaire voisine, tenue par une armée indépendante du Gouvernement, échappe à leur juridiction : ils n''ont aucune idée de ce qui s''y passe.'
  WHERE "slug" = 'police' AND "description" LIKE '%activités SCP%';
UPDATE "Faction" SET "description" = 'Administration municipale de RedLakes (États-Unis) : mairie et services civils. La base militaire voisine appartient à une armée qui ne dépend pas du Gouvernement ; la mairie peut travailler avec elle, sans rien savoir de ce qui s''y fait.'
  WHERE "slug" = 'gouvernement' AND "description" LIKE '%organisations secrètes%';
UPDATE "Faction" SET "description" = replace("description", 'est sa branche principale sous la métropole de RedLake.', 'est sa branche principale : il est enfoui sous une base militaire de RedLakes, qui n''est autre que la Fondation elle-même.')
  WHERE "slug" = 'fondation';

DROP TABLE _noms;

COMMIT;
