import { Prisma } from '@prisma/client';
import {
  MinecraftLinkService,
  isPlaceholderUuid,
  normalizeLinkCode,
} from './minecraft-link.service';

const UUID = '11111111-2222-4333-8444-555555555555';

function setup(options: {
  owner?: { id: string } | null;
  link?: object | null;
  userUuid?: string | null;
  consumed?: number;
  updateError?: Error;
}) {
  const user = {
    findUnique: jest.fn().mockResolvedValue(options.owner ?? null),
    findUniqueOrThrow: jest
      .fn()
      .mockResolvedValue({ minecraftUuid: options.userUuid ?? null }),
    update: options.updateError
      ? jest.fn().mockRejectedValue(options.updateError)
      : jest.fn().mockResolvedValue({}),
  };
  const minecraftLinkCode = {
    upsert: jest.fn().mockResolvedValue({}),
    findUnique: jest.fn().mockResolvedValue(options.link ?? null),
    deleteMany: jest.fn().mockResolvedValue({ count: options.consumed ?? 1 }),
  };
  const prisma = { user, minecraftLinkCode } as any;
  prisma.$transaction = (run: (tx: unknown) => unknown) => run(prisma);
  return { service: new MinecraftLinkService(prisma), user, minecraftLinkCode };
}

const valid = {
  id: 'l1',
  code: 'ABCDEF',
  minecraftUuid: UUID,
  minecraftUsername: 'Joueur',
  expiresAt: new Date(Date.now() + 60_000),
};

describe('MinecraftLinkService', () => {
  it('accepte le code avec tiret, espaces ou minuscules', () => {
    expect(normalizeLinkCode(' abc-d ef')).toBe('ABCDEF');
  });

  it('reconnaît les UUID provisoires', () => {
    expect(isPlaceholderUuid('offline-joueur')).toBe(true);
    expect(isPlaceholderUuid(UUID)).toBe(false);
  });

  it('donne un code sans caractère ambigu', async () => {
    const { service } = setup({});
    const result = await service.createCode(UUID, 'Joueur');
    expect(result).toMatchObject({ linked: false, expiresIn: 600 });
    expect(result.code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });

  it('ne donne pas de code à un compte Minecraft déjà relié', async () => {
    const { service, minecraftLinkCode } = setup({ owner: { id: 'u2' } });
    expect(await service.createCode(UUID, 'Joueur')).toEqual({ linked: true });
    expect(minecraftLinkCode.upsert).not.toHaveBeenCalled();
  });

  it('relie le compte et consomme le code', async () => {
    const { service, user, minecraftLinkCode } = setup({ link: valid });
    await service.link('u1', 'abc-def');
    expect(minecraftLinkCode.deleteMany).toHaveBeenCalled();
    expect(user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { minecraftUuid: UUID, minecraftUsername: 'Joueur' },
    });
  });

  it.each([
    ['inconnu', { link: null }],
    ['expiré', { link: { ...valid, expiresAt: new Date(0) } }],
    ['déjà utilisé', { link: valid, consumed: 0 }],
    ['pour un compte du site déjà relié', { link: valid, userUuid: 'autre' }],
  ])('refuse un code %s', async (_, options) => {
    const { service, user } = setup(options);
    await expect(service.link('u1', 'ABCDEF')).rejects.toThrow();
    expect(user.update).not.toHaveBeenCalled();
  });

  it('remplace un UUID provisoire', async () => {
    const { service, user } = setup({ link: valid, userUuid: 'dev-joueur' });
    await service.link('u1', 'ABCDEF');
    expect(user.update).toHaveBeenCalled();
  });

  it('explique un compte Minecraft pris par un autre compte', async () => {
    const { service } = setup({
      link: valid,
      updateError: new Prisma.PrismaClientKnownRequestError('x', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    });
    await expect(service.link('u1', 'ABCDEF')).rejects.toThrow(/déjà relié/);
  });
});
