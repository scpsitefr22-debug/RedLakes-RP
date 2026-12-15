import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditAction,
  PlatformEntityType,
  type Faction,
  type Grade,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { GradesService } from '../grades/grades.service';
import {
  checkAssignment,
  checkReorder,
  gradesUnder,
  leaderRole,
  outranks,
  type LeaderRole,
} from './leadership-rules';
import type {
  AssignMemberGradeDto,
  UpdateFactionDeputiesDto,
  UpdateFactionHierarchyDto,
  UpdateFactionProfileDto,
} from './dto/faction-management.dto';

export interface Viewer {
  id: string;
  role: string;
  username?: string | null;
  minecraftUsername?: string | null;
  discordUsername?: string | null;
}

type FactionGrade = Grade & { _count: { players: number } };

interface Context {
  faction: Faction;
  role: LeaderRole;
  grades: FactionGrade[];
  /** Grade du personnage du responsable dans cette faction (null pour l'admin ou s'il n'en a pas). */
  leaderGrade: FactionGrade | null;
}

const PROFILE_LABELS: Record<keyof UpdateFactionProfileDto, string> = {
  tagline: 'slogan',
  description: 'description',
  history: 'historique',
  objectives: 'objectifs',
};

function actorLabel(viewer: Viewer) {
  return (
    viewer.discordUsername ??
    viewer.minecraftUsername ??
    viewer.username ??
    'Responsable'
  );
}

function characterName(
  player: { rpFirstName: string | null; rpLastName: string | null },
  fallback: string,
) {
  return (
    [player.rpFirstName, player.rpLastName].filter(Boolean).join(' ') ||
    fallback
  );
}

/**
 * Gestion d'une faction par son chef et ses adjoints (voir leadership-rules.ts
 * pour les règles). Les grades d'une faction se reconnaissent à leur branche,
 * comme partout sur le site : la branche porte le nom de la faction, et la
 * Fondation regroupe toutes les branches du Site-12.
 */
@Injectable()
export class FactionManagementService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notifications: NotificationsService,
    private grades: GradesService,
  ) {}

  /** Factions que ce compte peut gérer (toutes pour l'admin). */
  async mine(viewer: Viewer) {
    const factions = await this.prisma.faction.findMany({
      where:
        viewer.role === 'ADMIN'
          ? { playable: true }
          : { OR: [{ chefId: viewer.id }, { deputyIds: { has: viewer.id } }] },
      orderBy: { name: 'asc' },
      select: { slug: true, name: true, chefId: true, deputyIds: true },
    });
    return factions.map((f) => ({
      slug: f.slug,
      name: f.name,
      role: leaderRole(f, viewer),
    }));
  }

  private async factionGrades(faction: Faction): Promise<FactionGrade[]> {
    const where =
      faction.slug === 'fondation'
        ? {
            branch: {
              notIn: (
                await this.prisma.faction.findMany({
                  where: { slug: { not: 'fondation' } },
                  select: { slug: true },
                })
              ).map((f) => f.slug),
            },
          }
        : { branch: faction.slug };
    return this.prisma.grade.findMany({
      where,
      include: { _count: { select: { players: true } } },
      orderBy: [{ branch: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  private async context(slug: string, viewer: Viewer): Promise<Context> {
    const faction = await this.prisma.faction.findUnique({ where: { slug } });
    if (!faction) throw new NotFoundException('Faction introuvable');
    const role = leaderRole(faction, viewer);
    if (!role)
      throw new ForbiddenException(
        'Seuls le chef et les adjoints de cette faction peuvent la gérer.',
      );

    const grades = await this.factionGrades(faction);
    let leaderGrade: FactionGrade | null = null;
    if (role !== 'ADMIN') {
      // Le personnage du responsable dans cette faction (l'actif en priorité).
      const characters = await this.prisma.player.findMany({
        where: { userId: viewer.id, factionId: faction.id },
        select: { gradeId: true, activeForUser: { select: { id: true } } },
      });
      characters.sort(
        (a, b) =>
          Number(Boolean(b.activeForUser)) - Number(Boolean(a.activeForUser)),
      );
      const gradeIds = new Set(grades.map((g) => g.id));
      const held = characters.find((c) => c.gradeId && gradeIds.has(c.gradeId));
      leaderGrade = held
        ? (grades.find((g) => g.id === held.gradeId) ?? null)
        : null;
    }
    return { faction, role, grades, leaderGrade };
  }

  async overview(slug: string, viewer: Viewer) {
    const { faction, role, grades, leaderGrade } = await this.context(
      slug,
      viewer,
    );
    const activeGrades = grades.filter((g) => !g.archivedAt);
    const below = new Set(
      gradesUnder(role, leaderGrade, grades).map((g) => g.id),
    );
    const gradeById = new Map(grades.map((g) => [g.id, g]));

    const characters = await this.prisma.player.findMany({
      where: { factionId: faction.id },
      orderBy: [{ seniority: 'asc' }],
      include: {
        user: { select: { id: true, username: true, minecraftUsername: true } },
        activeForUser: { select: { id: true } },
      },
    });

    const members = characters.map((c) => {
      const memberGrade = c.gradeId ? (gradeById.get(c.gradeId) ?? null) : null;
      const reason =
        role === 'ADMIN'
          ? null
          : checkAssignment({
              role,
              leaderGrade,
              memberIsSelf: c.userId === viewer.id,
              memberIsChef: c.userId === faction.chefId,
              memberGrade,
              // Une cible fictive tout en bas : on ne teste ici que le membre lui-même.
              targetGrade: {
                id: '__bottom__',
                branch: leaderGrade?.branch ?? '',
                sortOrder: Number.MAX_SAFE_INTEGER,
                clearanceLevel: 0,
              },
            });
      return {
        playerId: c.id,
        userId: c.userId,
        name: characterName(
          c,
          c.user.minecraftUsername ?? c.user.username ?? 'Agent',
        ),
        account: c.user.minecraftUsername ?? c.user.username ?? null,
        active: Boolean(c.activeForUser),
        gradeId: memberGrade?.id ?? null,
        gradeName: memberGrade?.name ?? c.grade,
        isChef: c.userId === faction.chefId,
        isDeputy: faction.deputyIds.includes(c.userId),
        editable: reason === null,
        lockedReason: reason,
      };
    });

    const accounts = new Map(members.map((m) => [m.userId, m]));
    return {
      faction: {
        id: faction.id,
        slug: faction.slug,
        name: faction.name,
        color: faction.color,
        tagline: faction.tagline,
        description: faction.description,
        history: faction.history,
        objectives: faction.objectives,
        chef: faction.chefId
          ? {
              userId: faction.chefId,
              name: accounts.get(faction.chefId)?.name ?? null,
            }
          : null,
        deputies: faction.deputyIds.map((id) => ({
          userId: id,
          name: accounts.get(id)?.name ?? null,
        })),
      },
      viewer: {
        role,
        gradeId: leaderGrade?.id ?? null,
        gradeName: leaderGrade?.name ?? null,
        canNameDeputies: role === 'ADMIN' || role === 'CHEF',
      },
      grades: grades.map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        branch: g.branch,
        sortOrder: g.sortOrder,
        clearanceLevel: g.clearanceLevel,
        pay: g.pay,
        archived: Boolean(g.archivedAt),
        updatedAt: g.updatedAt.toISOString(),
        playerCount: g._count.players,
        manageable: below.has(g.id),
      })),
      assignableGradeIds: activeGrades
        .filter((g) => below.has(g.id))
        .map((g) => g.id),
      members,
    };
  }

  async updateProfile(
    slug: string,
    viewer: Viewer,
    dto: UpdateFactionProfileDto,
  ) {
    const { faction } = await this.context(slug, viewer);
    // Un champ texte vidé redevient « non renseigné » (null), comme à la création.
    const text = (value: string) => value.trim() || null;
    const data: {
      tagline?: string | null;
      description?: string | null;
      history?: string | null;
      objectives?: string[];
    } = {};
    if (dto.tagline !== undefined) data.tagline = text(dto.tagline);
    if (dto.description !== undefined) data.description = text(dto.description);
    if (dto.history !== undefined) data.history = text(dto.history);
    if (dto.objectives !== undefined) {
      data.objectives = dto.objectives.map((o) => o.trim()).filter(Boolean);
    }
    const changed = (Object.keys(data) as (keyof typeof data)[]).filter(
      (key) => JSON.stringify(data[key]) !== JSON.stringify(faction[key]),
    );
    if (!changed.length) return { updated: false };

    await this.prisma.faction.update({ where: { id: faction.id }, data });
    await this.audit.log({
      entityType: PlatformEntityType.FACTION,
      entityId: faction.id,
      action: AuditAction.UPDATED,
      actorId: viewer.id,
      actorLabel: actorLabel(viewer),
      summary: `Fiche de ${faction.name} modifiée : ${changed.map((k) => PROFILE_LABELS[k]).join(', ')}`,
      metadata: { fields: changed },
    });
    return { updated: true };
  }

  async updateDeputies(
    slug: string,
    viewer: Viewer,
    dto: UpdateFactionDeputiesDto,
  ) {
    const { faction, role } = await this.context(slug, viewer);
    if (role !== 'ADMIN' && role !== 'CHEF') {
      throw new ForbiddenException(
        'Seul le chef de faction nomme ses adjoints.',
      );
    }
    const deputyIds = dto.deputyIds.filter((id) => id !== faction.chefId);
    const members = await this.prisma.player.findMany({
      where: { factionId: faction.id, userId: { in: deputyIds } },
      select: {
        userId: true,
        rpFirstName: true,
        rpLastName: true,
        user: { select: { minecraftUsername: true, username: true } },
      },
    });
    const memberIds = new Set(members.map((m) => m.userId));
    const outsiders = deputyIds.filter((id) => !memberIds.has(id));
    if (outsiders.length) {
      throw new BadRequestException(
        'Un adjoint doit avoir un personnage dans la faction.',
      );
    }

    const added = deputyIds.filter((id) => !faction.deputyIds.includes(id));
    const removed = faction.deputyIds.filter((id) => !deputyIds.includes(id));
    if (!added.length && !removed.length) return { updated: false };

    await this.prisma.faction.update({
      where: { id: faction.id },
      data: { deputyIds },
    });
    const nameOf = (id: string) => {
      const m = members.find((x) => x.userId === id);
      return m
        ? characterName(m, m.user.minecraftUsername ?? m.user.username ?? id)
        : id;
    };
    const parts = [
      added.length ? `nommé(s) : ${added.map(nameOf).join(', ')}` : '',
      removed.length ? `retiré(s) : ${removed.length}` : '',
    ].filter(Boolean);
    await this.audit.log({
      entityType: PlatformEntityType.FACTION,
      entityId: faction.id,
      action: AuditAction.UPDATED,
      actorId: viewer.id,
      actorLabel: actorLabel(viewer),
      summary: `Adjoints de ${faction.name} — ${parts.join(' ; ')}`,
      metadata: { added, removed },
    });
    if (added.length) {
      await this.notifications.notifyMany(added, {
        title: `Adjoint — ${faction.name}`,
        body: `Tu es nommé adjoint de ${faction.name}. Tu peux maintenant gérer la faction depuis « Ma faction ».`,
        entityType: PlatformEntityType.FACTION,
        entityId: faction.id,
      });
    }
    return { updated: true };
  }

  async updateHierarchy(
    slug: string,
    viewer: Viewer,
    dto: UpdateFactionHierarchyDto,
  ) {
    const { role, grades, leaderGrade } = await this.context(slug, viewer);
    const byId = new Map(grades.map((g) => [g.id, g]));
    const allowed = new Set(
      gradesUnder(role, leaderGrade, grades).map((g) => g.id),
    );

    const moves: { id: string; branch: string; from: number; to: number }[] =
      [];
    for (const change of dto.changes) {
      const grade = byId.get(change.id);
      if (!grade)
        throw new BadRequestException(
          "Un des grades n'appartient pas à cette faction.",
        );
      if (!allowed.has(grade.id)) {
        throw new ForbiddenException(
          `« ${grade.name} » n'est pas sous ton grade : tu ne peux pas le modifier.`,
        );
      }
      if (
        change.archived === true &&
        !grade.archivedAt &&
        grade._count.players > 0 &&
        role !== 'ADMIN'
      ) {
        throw new BadRequestException(
          `« ${grade.name} » est encore porté par ${grade._count.players} personnage(s) : change d'abord leur grade.`,
        );
      }
      if (
        change.sortOrder !== undefined &&
        change.sortOrder !== grade.sortOrder
      ) {
        moves.push({
          id: grade.id,
          branch: grade.branch,
          from: grade.sortOrder,
          to: change.sortOrder,
        });
      }
    }
    if (role !== 'ADMIN') {
      const error = checkReorder(moves);
      if (error) throw new ForbiddenException(error);
    }

    // Seuls la place et le retrait passent : habilitations et accès restent au staff.
    return this.grades.updateAccess(
      dto.changes.map(({ id, updatedAt, sortOrder, archived }) => ({
        id,
        updatedAt,
        sortOrder,
        archived,
      })),
      { id: viewer.id, label: actorLabel(viewer) },
    );
  }

  async assignMemberGrade(
    slug: string,
    viewer: Viewer,
    playerId: string,
    dto: AssignMemberGradeDto,
  ) {
    const { faction, role, grades, leaderGrade } = await this.context(
      slug,
      viewer,
    );
    const member = await this.prisma.player.findUnique({
      where: { id: playerId },
      include: {
        user: { select: { minecraftUsername: true, username: true } },
      },
    });
    if (!member || member.factionId !== faction.id) {
      throw new NotFoundException(
        "Ce personnage n'appartient pas à la faction.",
      );
    }
    const target = grades.find((g) => g.id === dto.gradeId);
    if (!target || target.archivedAt) {
      throw new BadRequestException(
        "Ce grade n'existe pas (ou plus) dans la faction.",
      );
    }
    const memberGrade = member.gradeId
      ? (grades.find((g) => g.id === member.gradeId) ?? null)
      : null;
    const error = checkAssignment({
      role,
      leaderGrade,
      memberIsSelf: member.userId === viewer.id,
      memberIsChef: member.userId === faction.chefId,
      memberGrade,
      targetGrade: target,
    });
    if (error) throw new ForbiddenException(error);
    if (memberGrade?.id === target.id) return { updated: false };

    await this.prisma.player.update({
      where: { id: member.id },
      data: {
        gradeId: target.id,
        grade: target.name,
        roleUpdatedAt: new Date(),
      },
    });

    const name = characterName(
      member,
      member.user.minecraftUsername ?? member.user.username ?? 'Agent',
    );
    const direction =
      memberGrade && outranks(memberGrade, target) ? 'rétrogradé' : 'promu';
    await this.audit.log({
      entityType: PlatformEntityType.PLAYER,
      entityId: member.id,
      action: AuditAction.UPDATED,
      actorId: viewer.id,
      actorLabel: actorLabel(viewer),
      summary: `${faction.name} — ${name} ${direction} : ${memberGrade?.name ?? member.grade} → ${target.name}`,
      metadata: {
        factionId: faction.id,
        previousGradeId: memberGrade?.id ?? null,
        newGradeId: target.id,
      },
    });
    await this.notifications.notify({
      userId: member.userId,
      title: `Nouveau grade — ${faction.name}`,
      body: `${name} est désormais ${target.name}.`,
      entityType: PlatformEntityType.PLAYER,
      entityId: member.id,
    });
    return { updated: true };
  }
}
