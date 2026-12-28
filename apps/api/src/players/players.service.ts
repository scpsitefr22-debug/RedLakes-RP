import { formatMatricule } from '../common/matricule';
import { titreGrade } from '../common/titre-grade';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Grade, Faction, Team, User, UserRole, StaffRank, PlatformEntityType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../platform/audit.service';
import { clearanceForGrade } from './grade-clearance';
import { ALL_DEPARTMENTS } from '../common/department-visibility';

const MAX_CHARACTERS_PER_ACCOUNT = 5;

/**
 * Profil de permissions "derive du Grade" — voir REDLAKES-CORE-SPEC.md,
 * section Permissions : "suppression progressive de PLAYER/STAFF/ADMIN au
 * profit de permissions derivees du Grade... le systeme actuel reste en
 * place EN PARALLELE jusqu'a preuve que les permissions derivees donnent
 * les memes resultats." Ceci EST cette premiere preuve — un profil
 * calcule en lecture seule, compare au systeme actuel, mais qui
 * n'autorise ni ne bloque encore rien. Aucun @Roles/@MinRank existant
 * n'est touche par ce lot.
 *
 * Regle explicite a respecter en continu (memoire projet) : un grade RP
 * (ex. Directeur de Branche) ne doit JAMAIS auto-devenir STAFF. Ce profil
 * reste donc purement informatif/comparatif ; la decision de brancher un
 * jour une vraie regle dessus revient au staff, pas a un calcul automatique.
 */
export interface DerivedPermissionProfile {
  userId: string;
  activeCharacterId: string | null;
  gradeId: string | null;
  gradeName: string | null;
  clearanceLevel: number;
  departmentId: string | null;
  departmentName: string | null;
  factionId: string | null;
  factionName: string | null;
  isDepartmentChief: boolean;
  isFactionChief: boolean;
  isTeamChief: boolean;
  currentRole: UserRole;
  currentStaffRank: StaffRank | null;
}

@Injectable()
export class PlayersService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  formatProfile(player: {
    grade: string;

    gradeInfo: (Grade & { departmentRef?: { slug: string; directorGradeName: string | null } | null }) | null;

    faction: string;

    factionInfo: Faction | null;

    teamName: string | null;

    teamInfo: Team | null;

    rpFirstName: string | null;

    rpLastName: string | null;

    titreFeminin: boolean;

    matriculeNumero: number | null;

    playtime: number;

    reputation: number;

    sanctions: number;

    medals: string[];

    achievements: unknown;

    roleUpdatedAt: Date;

    seniority: Date;

    user: {
      minecraftUsername: string | null;

      minecraftUuid: string | null;

      avatarUrl: string | null;

      role: string;

      staffRank: StaffRank | null;

      discordId: string | null;

      discordUsername: string | null;

      username: string | null;

      passwordHash: string | null;

      createdAt: Date;
    };
  }) {
    return {
      grade: player.grade,

      gradeTitre: titreGrade(player.grade, player.titreFeminin),

      titreFeminin: player.titreFeminin,

      gradeInfo: player.gradeInfo,

      // Habilitation reelle du catalogue en priorite, regex en filet de
      // securite pour un grade texte libre hors catalogue (voir aussi
      // reports.service.ts, meme principe) — jamais recalculee/simulee
      // cote client (regle du spec CORE : clearance verifiee cote API).
      clearanceLevel: player.gradeInfo?.clearanceLevel ?? clearanceForGrade(player.grade),

      faction: player.faction,

      factionInfo: player.factionInfo,

      teamName: player.teamName,

      teamInfo: player.teamInfo,

      rpFirstName: player.rpFirstName,

      rpLastName: player.rpLastName,

      matricule: formatMatricule(player),

      playtime: player.playtime,

      reputation: player.reputation,

      sanctions: player.sanctions,

      medals: player.medals,

      achievements: player.achievements,

      roleUpdatedAt: player.roleUpdatedAt,

      seniority: player.seniority,

      user: {
        minecraftUsername: player.user.minecraftUsername,

        minecraftUuid: player.user.minecraftUuid,

        avatarUrl: player.user.avatarUrl,

        role: player.user.role,

        staffRank: player.user.staffRank,

        discordLinked: !!player.user.discordId,

        discordUsername: player.user.discordUsername,

        redlakesUsername: player.user.username,

        hasPassword: !!player.user.passwordHash,

        createdAt: player.user.createdAt,
      },
    };
  }

  async findAll() {
    const players = await this.prisma.player.findMany({
      // Un compte peut avoir plusieurs personnages (Player) — le trombinoscope
      // ne montre que le personnage actif de chacun, pas tous ses alts.
      where: { activeForUser: { isNot: null } },
      include: {
        gradeInfo: { include: { departmentRef: true } },

        factionInfo: true,

        teamInfo: true,

        user: {
          select: {
            minecraftUsername: true,

            username: true,

            avatarUrl: true,

            discordId: true,
          },
        },
      },

      orderBy: { roleUpdatedAt: 'desc' },

      take: 100,
    });

    return players.map((p) => ({
      id: p.id,

      matricule: formatMatricule(p),

      grade: p.grade,

      gradeTitre: titreGrade(p.grade, p.titreFeminin),

      gradeInfo: p.gradeInfo,

      faction: p.faction,

      factionInfo: p.factionInfo,

      teamName: p.teamName,

      teamInfo: p.teamInfo,

      rpFirstName: p.rpFirstName,

      rpLastName: p.rpLastName,

      reputation: p.reputation,

      medals: p.medals,

      roleUpdatedAt: p.roleUpdatedAt,

      // Sans l'UUID complet ni les details du compte.
      user: {
        minecraftUsername: p.user.minecraftUsername,
        username: p.user.username,
        avatarUrl: p.user.avatarUrl,
        discordId: p.user.discordId,
      },
    }));
  }

  /** Resout l'id du personnage actif d'un compte (User.activeCharacterId). */
  private async resolveActiveCharacterId(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCharacterId: true },
    });
    if (!user?.activeCharacterId) {
      throw new NotFoundException('Profil joueur introuvable');
    }
    return user.activeCharacterId;
  }

  /** Departement courant du joueur (personnage actif), derive de son grade. */
  async getDepartmentId(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCharacterId: true, role: true },
    });
    // Le compte Fondateur (ADMIN) voit le contenu de tous les départements,
    // quel que soit le grade de son personnage — c'est un rôle, pas un grade RP.
    if (user?.role === UserRole.ADMIN) return ALL_DEPARTMENTS;
    if (!user?.activeCharacterId) return null;
    const player = await this.prisma.player.findUnique({
      where: { id: user.activeCharacterId },
      select: { gradeInfo: { select: { departmentRefId: true } } },
    });
    return player?.gradeInfo?.departmentRefId ?? null;
  }

  /**
   * Habilitation reelle (1-5) du personnage actif — meme resolution que
   * formatProfile (catalogue en priorite, regex en filet de securite),
   * exposee ici pour les endpoints qui doivent filtrer du contenu par
   * clearance sans avoir deja charge tout le profil (ex. documents
   * classifies). 1 (public) si aucun personnage actif.
   */
  async getClearanceLevel(userId: string): Promise<number> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCharacterId: true, role: true },
    });
    if (user?.role === UserRole.ADMIN) return 5;
    if (!user?.activeCharacterId) return 1;
    const player = await this.prisma.player.findUnique({
      where: { id: user.activeCharacterId },
      select: { grade: true, gradeInfo: { select: { clearanceLevel: true } } },
    });
    if (!player) return 1;
    return player.gradeInfo?.clearanceLevel ?? clearanceForGrade(player.grade);
  }

  /** Voir le commentaire sur DerivedPermissionProfile plus haut dans ce fichier. */
  async resolveDerivedPermissions(userId: string): Promise<DerivedPermissionProfile> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        staffRank: true,
        activeCharacterId: true,
        activeCharacter: {
          select: {
            grade: true,
            gradeInfo: {
              select: {
                id: true,
                name: true,
                clearanceLevel: true,
                departmentRef: { select: { id: true, name: true, chefId: true } },
              },
            },
            factionInfo: { select: { id: true, name: true, chefId: true } },
            teamInfo: { select: { id: true, chefId: true } },
          },
        },
      },
    });

    const character = user.activeCharacter;
    const clearanceLevel = character
      ? (character.gradeInfo?.clearanceLevel ?? clearanceForGrade(character.grade))
      : 1;

    return {
      userId: user.id,
      activeCharacterId: user.activeCharacterId,
      gradeId: character?.gradeInfo?.id ?? null,
      gradeName: character?.gradeInfo?.name ?? character?.grade ?? null,
      clearanceLevel,
      departmentId: character?.gradeInfo?.departmentRef?.id ?? null,
      departmentName: character?.gradeInfo?.departmentRef?.name ?? null,
      factionId: character?.factionInfo?.id ?? null,
      factionName: character?.factionInfo?.name ?? null,
      isDepartmentChief:
        !!character?.gradeInfo?.departmentRef &&
        character.gradeInfo.departmentRef.chefId === userId,
      isFactionChief:
        !!character?.factionInfo && character.factionInfo.chefId === userId,
      isTeamChief: !!character?.teamInfo && character.teamInfo.chefId === userId,
      currentRole: user.role,
      currentStaffRank: user.staffRank,
    };
  }

  /**
   * Rapport de comparaison pour tous les comptes avec un personnage actif —
   * l'outil de "preuve" demande par le spec avant toute bascule reelle.
   * "matches" compare une premiere hypothese (chef de departement/faction/
   * equipe <-> compte STAFF ou ADMIN) — une observation, pas une regle
   * appliquee. Reserve au staff (donnees de tous les comptes).
   */
  async compareGradePermissions() {
    const users = await this.prisma.user.findMany({
      where: { activeCharacterId: { not: null } },
      select: {
        id: true,
        minecraftUsername: true,
        discordUsername: true,
        username: true,
      },
    });

    const rows = await Promise.all(
      users.map(async (u) => {
        const profile = await this.resolveDerivedPermissions(u.id);
        const label =
          u.discordUsername ?? u.minecraftUsername ?? u.username ?? u.id;
        const derivedLead =
          profile.isDepartmentChief || profile.isFactionChief || profile.isTeamChief;
        const currentlyStaff =
          profile.currentRole === UserRole.STAFF ||
          profile.currentRole === UserRole.ADMIN;
        return {
          label,
          ...profile,
          derivedLead,
          currentlyStaff,
          matches: derivedLead === currentlyStaff,
        };
      }),
    );

    return {
      generatedAt: new Date().toISOString(),
      total: rows.length,
      agreementCount: rows.filter((r) => r.matches).length,
      rows,
    };
  }

  async findIdByUsername(username: string) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { activeCharacterId: true },
    });
    return user?.activeCharacterId ?? null;
  }

  async findByUsername(username: string) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { activeCharacterId: true },
    });
    if (!user?.activeCharacterId) throw new NotFoundException('Joueur introuvable');

    const player = await this.prisma.player.findUnique({
      where: { id: user.activeCharacterId },

      include: {
        gradeInfo: { include: { departmentRef: true } },

        factionInfo: true,

        teamInfo: true,

        user: {
          select: {
            minecraftUsername: true,

            minecraftUuid: true,

            avatarUrl: true,

            discordId: true,

            discordUsername: true,

            username: true,

            passwordHash: true,

            createdAt: true,

            role: true,

            staffRank: true,
          },
        },
      },
    });

    if (!player) throw new NotFoundException('Joueur introuvable');

    // Dossier PUBLIC (aucune auth requise) — contrairement a getDashboard
    // (qui reutilise le meme formatProfile pour le proprietaire du compte),
    // on retire ici tout ce qui est un detail de compte HRP plutot qu'une
    // info de personnage RP : identifiant Discord, UUID Minecraft, si un
    // mot de passe est defini, date de creation du compte.
    const profile = this.formatProfile(player);
    const { discordUsername, minecraftUuid, hasPassword, createdAt, ...publicUser } =
      profile.user;
    return { ...profile, user: publicUser };
  }

  async getDashboard(userId: string) {
    const activeCharacterId = await this.resolveActiveCharacterId(userId);
    const player = await this.prisma.player.findUnique({
      where: { id: activeCharacterId },

      include: {
        gradeInfo: { include: { departmentRef: true } },

        factionInfo: true,

        teamInfo: true,

        user: {
          select: {
            minecraftUsername: true,

            minecraftUuid: true,

            avatarUrl: true,

            role: true,

            staffRank: true,

            discordId: true,

            discordUsername: true,

            username: true,

            passwordHash: true,

            createdAt: true,
          },
        },
      },
    });

    if (!player) throw new NotFoundException('Profil joueur introuvable');

    return this.formatProfile(player);
  }

  /**
   * Historique de carriere reel — alimente par PlayerAssignment, ecrit
   * automatiquement a chaque changement de faction/departement (voir
   * SyncService.recordAssignmentChange). Retourne un intitule lisible au
   * lieu du cuid brut de l'entite.
   */
  async getCareerHistory(userId: string) {
    const activeCharacterId = await this.resolveActiveCharacterId(userId);

    const assignments = await this.prisma.playerAssignment.findMany({
      where: { playerId: activeCharacterId },
      orderBy: { startedAt: 'desc' },
    });

    const factionIds = assignments
      .filter((a) => a.entityType === 'FACTION')
      .map((a) => a.entityId);
    const departmentIds = assignments
      .filter((a) => a.entityType === 'DEPARTMENT')
      .map((a) => a.entityId);

    const [factions, departments] = await Promise.all([
      factionIds.length
        ? this.prisma.faction.findMany({
            where: { id: { in: factionIds } },
            select: { id: true, name: true },
          })
        : [],
      departmentIds.length
        ? this.prisma.department.findMany({
            where: { id: { in: departmentIds } },
            select: { id: true, name: true },
          })
        : [],
    ]);
    const factionNames = new Map(factions.map((f) => [f.id, f.name]));
    const departmentNames = new Map(departments.map((d) => [d.id, d.name]));

    return assignments.map((a) => ({
      id: a.id,
      entityType: a.entityType,
      label:
        a.entityType === 'FACTION'
          ? (factionNames.get(a.entityId) ?? 'Faction inconnue')
          : (departmentNames.get(a.entityId) ?? 'Département inconnu'),
      startedAt: a.startedAt,
      endedAt: a.endedAt,
    }));
  }

  /** Tous les personnages d'un compte, avec lequel est actuellement actif. */
  async listCharacters(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeCharacterId: true },
    });

    const characters = await this.prisma.player.findMany({
      where: { userId },
      include: { factionInfo: true, gradeInfo: true },
      orderBy: { createdAt: 'asc' },
    });

    return characters.map((c) => ({
      id: c.id,
      grade: c.grade,
      gradeTitre: titreGrade(c.grade, c.titreFeminin),
      gradeInfo: c.gradeInfo,
      faction: c.faction,
      factionInfo: c.factionInfo,
      rpFirstName: c.rpFirstName,
      rpLastName: c.rpLastName,
      createdAt: c.createdAt,
      isActive: c.id === user?.activeCharacterId,
    }));
  }

  /** Nouveau personnage — demarre Civil, comme un compte flambant neuf. */
  async createCharacter(
    userId: string,
    data: { rpFirstName?: string; rpLastName?: string; titreFeminin?: boolean } = {},
  ) {
    const count = await this.prisma.player.count({ where: { userId } });
    if (count >= MAX_CHARACTERS_PER_ACCOUNT) {
      throw new BadRequestException(
        `Maximum ${MAX_CHARACTERS_PER_ACCOUNT} personnages par compte`,
      );
    }
    return this.prisma.player.create({
      data: {
        userId,
        grade: 'Civil',
        faction: 'Civil',
        rpFirstName: data.rpFirstName || null,
        rpLastName: data.rpLastName || null,
        titreFeminin: data.titreFeminin ?? false,
      },
    });
  }

  /** Change le personnage actif du compte (doit lui appartenir). */
  async activateCharacter(userId: string, characterId: string) {
    const character = await this.prisma.player.findUnique({
      where: { id: characterId },
    });
    if (!character || character.userId !== userId) {
      throw new NotFoundException('Personnage introuvable');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { activeCharacterId: characterId },
    });

    return this.getDashboard(userId);
  }

  /** Personnages RP d'un compte, vus par le staff via son pseudo Minecraft. */
  async listCharactersByUsername(username: string) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { id: true, activeCharacterId: true },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const characters = await this.prisma.player.findMany({
      where: { userId: user.id },
      include: { factionInfo: true, gradeInfo: true },
      orderBy: { createdAt: 'asc' },
    });

    return characters.map((c) => ({
      id: c.id,
      grade: c.grade,
      gradeTitre: titreGrade(c.grade, c.titreFeminin),
      gradeInfo: c.gradeInfo,
      faction: c.faction,
      factionInfo: c.factionInfo,
      rpFirstName: c.rpFirstName,
      rpLastName: c.rpLastName,
      createdAt: c.createdAt,
      active: c.id === user.activeCharacterId,
    }));
  }

  /**
   * Suppression d'un personnage RP — reservee au STAFF/ADMIN (voir @Roles
   * sur le controller), jamais en self-service pour un PLAYER : un joueur
   * simple ne doit pas pouvoir effacer son propre historique RP (sanctions,
   * affectations) sans validation. Si le personnage supprime etait le
   * personnage actif du compte, on bascule automatiquement sur un autre
   * personnage restant (sinon le compte se retrouve onboarded mais sans
   * personnage actif).
   */
  async deleteCharacter(
    username: string,
    characterId: string,
    actorId: string,
    actorLabel: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { id: true, activeCharacterId: true },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    await this.deleteCharacterForUser(user.id, characterId, actorId, actorLabel, username);

    return this.listCharactersByUsername(username);
  }

  /**
   * Meme suppression que `deleteCharacter`, mais adressee par userId plutot
   * que par pseudo Minecraft — utilisee par le raccourci self-service
   * `DELETE /players/me/characters/:id` (toujours reserve STAFF/ADMIN via
   * @Roles sur le controller) pour qu'un membre du staff puisse nettoyer
   * ses PROPRES personnages de test directement depuis son tableau de bord,
   * sans passer par la fiche joueur d'un pseudo.
   */
  async deleteCharacterForUser(
    userId: string,
    characterId: string,
    actorId: string,
    actorLabel: string,
    actorUsername?: string,
  ) {
    const character = await this.prisma.player.findUnique({
      where: { id: characterId },
    });
    if (!character || character.userId !== userId) {
      throw new NotFoundException('Personnage introuvable');
    }

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { activeCharacterId: true },
    });

    if (character.id === user.activeCharacterId) {
      const fallback = await this.prisma.player.findFirst({
        where: { userId, id: { not: characterId } },
        orderBy: { createdAt: 'asc' },
      });
      await this.prisma.user.update({
        where: { id: userId },
        data: { activeCharacterId: fallback?.id ?? null },
      });
    }

    await this.prisma.player.delete({ where: { id: characterId } });

    await this.audit.log({
      entityType: PlatformEntityType.PLAYER,
      entityId: characterId,
      action: 'DELETED',
      actorId,
      actorLabel,
      summary: `Personnage RP supprimé : ${[character.rpFirstName, character.rpLastName].filter(Boolean).join(' ') || characterId}${actorUsername ? ` (${actorUsername})` : ''}`,
      metadata: {
        targetUserId: userId,
        grade: character.grade,
        faction: character.faction,
      },
    });
  }

  /**
   * Seul moyen de changer le role (PLAYER/STAFF/ADMIN) et le rang staff
   * (Surveillant/Officier/Coordinateur Général) d'un compte — jusqu'ici il
   * fallait modifier la base a la main, sans aucune trace. Reserve a
   * l'ADMIN (voir @Roles sur le controller), journalise via AuditService
   * pour laisser une trace de qui a promu/retrograde qui. Le rang n'a de
   * sens que pour STAFF — il est efface des qu'on quitte STAFF (ADMIN =
   * Fondateur, acces total ; PLAYER n'en a pas besoin).
   */
  async updateRole(
    username: string,
    role: UserRole,
    staffRank: StaffRank | undefined,
    actorId: string,
    actorLabel: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return this.applyRoleChange(user, role, staffRank, actorId, actorLabel);
  }

  /**
   * Même changement de rôle, mais par id de compte : l'écran « Accès & rôles »
   * doit aussi atteindre les comptes sans pseudo Minecraft ni personnage
   * (inscription pas terminée, recrue pas encore créée en jeu).
   */
  async updateRoleByUserId(
    userId: string,
    role: UserRole,
    staffRank: StaffRank | undefined,
    actorId: string,
    actorLabel: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return this.applyRoleChange(user, role, staffRank, actorId, actorLabel);
  }

  /**
   * Tous les comptes, y compris ceux sans personnage actif (contrairement à
   * findAll, qui ne liste que les personnages) — base de l'écran
   * « Accès & rôles ». Aucun secret n'est renvoyé (ni hash, ni jeton).
   */
  async listAccounts(search?: string) {
    const q = search?.trim();
    const users = await this.prisma.user.findMany({
      where: q
        ? {
            OR: [
              { username: { contains: q, mode: 'insensitive' } },
              { minecraftUsername: { contains: q, mode: 'insensitive' } },
              { discordUsername: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      select: {
        id: true,
        username: true,
        minecraftUsername: true,
        discordUsername: true,
        role: true,
        staffRank: true,
        onboardedAt: true,
        createdAt: true,
        activeCharacter: {
          select: { grade: true, rpFirstName: true, rpLastName: true },
        },
      },
      orderBy: [{ role: 'desc' }, { createdAt: 'asc' }],
      take: 200,
    });

    return users.map((u) => ({
      id: u.id,
      username: u.username,
      minecraftUsername: u.minecraftUsername,
      discordUsername: u.discordUsername,
      role: u.role,
      staffRank: u.staffRank,
      onboarded: u.onboardedAt !== null,
      characterName:
        [u.activeCharacter?.rpFirstName, u.activeCharacter?.rpLastName]
          .filter(Boolean)
          .join(' ') || null,
      grade: u.activeCharacter?.grade ?? null,
      createdAt: u.createdAt,
    }));
  }

  private async applyRoleChange(
    user: User,
    role: UserRole,
    staffRank: StaffRank | undefined,
    actorId: string,
    actorLabel: string,
  ) {
    const username =
      user.username ?? user.minecraftUsername ?? user.discordUsername ?? user.id;

    if (user.id === actorId && user.role === UserRole.ADMIN && role !== UserRole.ADMIN) {
      throw new BadRequestException(
        "Tu ne peux pas retirer ton propre accès administrateur — demande à un autre administrateur.",
      );
    }

    const previousRole = user.role;
    const previousRank = user.staffRank;
    const nextRank = role === UserRole.STAFF ? (staffRank ?? previousRank) : null;

    if (previousRole === role && previousRank === nextRank) {
      return {
        minecraftUsername: username,
        role,
        staffRank: nextRank,
        unchanged: true,
      };
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { role, staffRank: nextRank },
    });

    const roleLabel = (r: UserRole, rank: StaffRank | null) =>
      rank ? `${r} (${rank})` : r;

    await this.audit.log({
      entityType: PlatformEntityType.USER,
      entityId: user.id,
      action: 'ROLE_CHANGED',
      actorId,
      actorLabel,
      summary: `Rôle de ${username} changé : ${roleLabel(previousRole, previousRank)} → ${roleLabel(role, nextRank)}`,
      metadata: {
        previousRole,
        newRole: role,
        previousRank,
        newRank: nextRank,
        targetUsername: username,
      },
    });

    return {
      minecraftUsername: username,
      role: updated.role,
      staffRank: updated.staffRank,
      previousRole,
      previousRank,
      unchanged: false,
    };
  }

  /**
   * Affecte un Grade (le "metier") au personnage actif d'un joueur — geste
   * courant sans equivalent web jusqu'ici (le seul chemin reel etait la
   * sync Discord/MC via un nom de grade en texte libre, voir sync.service.ts).
   * Synchronise aussi les champs texte legacy (grade/faction) et factionId
   * pour rester coherent avec tout le code qui lit encore ces chaines.
   */
  /**
   * Le staff corrige le numéro de matricule d'un personnage. Le nouveau numéro
   * doit n'avoir jamais été émis ; l'ancien reste inscrit dans MatriculeEmis
   * et ne sera donc jamais redonné à personne.
   */
  async setMatricule(
    username: string,
    numero: number,
    actorId: string,
    actorLabel: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { activeCharacterId: true },
    });
    if (!user?.activeCharacterId) {
      throw new BadRequestException(`${username} n'a pas de personnage actif`);
    }
    const characterId = user.activeCharacterId;
    const label = String(numero).padStart(4, '0');

    const updated = await this.prisma.$transaction(async (tx) => {
      const already = await tx.matriculeEmis.findUnique({ where: { numero } });
      if (already) {
        throw new ConflictException(
          `Le numéro ${label} a déjà été émis : un matricule n'est jamais réattribué`,
        );
      }
      const previous = await tx.player.findUnique({
        where: { id: characterId },
        select: { matriculeNumero: true },
      });
      await tx.matriculeEmis.create({ data: { numero } });
      const player = await tx.player.update({
        where: { id: characterId },
        data: { matriculeNumero: numero },
      });
      return { player, previous: previous?.matriculeNumero ?? null };
    });

    await this.audit.log({
      entityType: PlatformEntityType.PLAYER,
      entityId: updated.player.id,
      action: 'UPDATED',
      actorId,
      actorLabel,
      summary: `Numéro de matricule de ${username} : ${
        updated.previous == null ? '—' : String(updated.previous).padStart(4, '0')
      } → ${label} (l'ancien numéro est retiré à vie)`,
    });
    return { numero };
  }

  async assignGrade(
    username: string,
    gradeId: string,
    actorId: string,
    actorLabel: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ minecraftUsername: username }, { username }] },
      select: { activeCharacterId: true },
    });
    if (!user?.activeCharacterId) {
      throw new BadRequestException(
        `${username} n'a pas de personnage actif — impossible d'affecter un grade`,
      );
    }

    const grade = await this.prisma.grade.findUnique({
      where: { id: gradeId },
      include: { departmentRef: { include: { faction: true } } },
    });
    if (!grade) throw new NotFoundException('Grade introuvable');

    const previous = await this.prisma.player.findUnique({
      where: { id: user.activeCharacterId },
      select: { grade: true, gradeId: true },
    });

    const updated = await this.prisma.player.update({
      where: { id: user.activeCharacterId },
      data: {
        gradeId: grade.id,
        grade: grade.name,
        ...(grade.departmentRef?.faction
          ? { factionId: grade.departmentRef.faction.id, faction: grade.departmentRef.faction.name }
          : {}),
        roleUpdatedAt: new Date(),
      },
    });

    await this.audit.log({
      entityType: PlatformEntityType.PLAYER,
      entityId: updated.id,
      action: 'UPDATED',
      actorId,
      actorLabel,
      summary: `Grade de ${username} affecté : ${previous?.grade ?? '—'} → ${grade.name}`,
      metadata: { previousGradeId: previous?.gradeId, newGradeId: grade.id, targetUsername: username },
    });

    return updated;
  }
}
