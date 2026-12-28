import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

/** Sans I, L, O, 0 ni 1 : le joueur recopie le code depuis l'écran du jeu. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const CODE_TTL_MS = 10 * 60 * 1000;

const ALREADY_LINKED =
  'Ce compte Minecraft est déjà relié à un autre compte du site. Contacte le staff.';

/** « abc-def », « ABC DEF » et « ABCDEF » désignent le même code. */
export function normalizeLinkCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** UUID provisoire posé par l'ancien outil de rôles ou la connexion de développement. */
export function isPlaceholderUuid(uuid: string): boolean {
  return uuid.startsWith('offline-') || uuid.startsWith('dev-');
}

function generateCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join('');
}

/**
 * Liaison compte du site ↔ compte Minecraft. La preuve vient du jeu : seul le
 * plugin (clé de synchronisation) obtient un code, pour un joueur dont
 * l'identité a été vérifiée à la connexion. Le site ne croit jamais un pseudo
 * tapé à la main.
 */
@Injectable()
export class MinecraftLinkService {
  constructor(private prisma: PrismaService) {}

  async createCode(minecraftUuid: string, minecraftUsername: string) {
    const uuid = minecraftUuid.toLowerCase();
    const owner = await this.prisma.user.findUnique({
      where: { minecraftUuid: uuid },
      select: { id: true },
    });
    if (owner) return { linked: true as const };

    const data = {
      code: generateCode(),
      minecraftUsername,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    };
    await this.prisma.minecraftLinkCode.upsert({
      where: { minecraftUuid: uuid },
      update: data,
      create: { ...data, minecraftUuid: uuid },
    });
    return {
      linked: false as const,
      code: data.code,
      expiresIn: CODE_TTL_MS / 1000,
    };
  }

  async link(userId: string, input: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const link = await tx.minecraftLinkCode.findUnique({
          where: { code: normalizeLinkCode(input) },
        });
        if (!link || link.expiresAt < new Date()) {
          throw new BadRequestException(
            'Code invalide ou expiré. Redemande un code en jeu.',
          );
        }

        const user = await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { minecraftUuid: true },
        });
        if (
          user.minecraftUuid &&
          user.minecraftUuid !== link.minecraftUuid &&
          !isPlaceholderUuid(user.minecraftUuid)
        ) {
          throw new ConflictException(
            'Ton compte du site est déjà relié à un autre compte Minecraft. Contacte le staff pour en changer.',
          );
        }

        // Usage unique, même si le formulaire part deux fois en même temps.
        const consumed = await tx.minecraftLinkCode.deleteMany({
          where: { id: link.id, code: link.code },
        });
        if (consumed.count !== 1) {
          throw new BadRequestException(
            'Code invalide ou expiré. Redemande un code en jeu.',
          );
        }

        await tx.user.update({
          where: { id: userId },
          data: {
            minecraftUuid: link.minecraftUuid,
            minecraftUsername: link.minecraftUsername,
          },
        });
        return { success: true, minecraftUsername: link.minecraftUsername };
      });
    } catch (error) {
      // UUID ou pseudo déjà porté par un autre compte (contraintes uniques).
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(ALREADY_LINKED);
      }
      throw error;
    }
  }
}
