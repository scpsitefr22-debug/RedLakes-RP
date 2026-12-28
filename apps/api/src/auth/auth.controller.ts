import {
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Res,
  Req,
  Body,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { UseGuards } from '@nestjs/common';
import { SyncService } from '../sync/sync.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { LinkMinecraftDto } from './dto/link-minecraft.dto';
import { MinecraftLinkService } from '../sync/minecraft-link.service';
import { SetPasswordDto } from './dto/set-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private config: ConfigService,
    private sync: SyncService,
    private minecraftLink: MinecraftLinkService,
  ) {}

  @Get('discord')
  discordLogin(@Res() res: Response) {
    const clientId = this.config.get('DISCORD_CLIENT_ID');
    const clientSecret = this.config.get('DISCORD_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      return res.redirect(
        `${this.config.get('WEB_URL')}/connexion?error=discord_not_configured`,
      );
    }
    return res.redirect(this.auth.getDiscordAuthUrl());
  }

  @Get('discord/callback')
  async discordCallback(
    @Query('code') code: string,
    @Query('error') oauthError: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const webUrl = this.config.get('WEB_URL') ?? 'http://localhost:3000';

    if (oauthError || !code) {
      return res.redirect(`${webUrl}/connexion?error=discord_oauth_denied`);
    }

    // Chemin normal : un compte pseudo/mot de passe est deja connecte, on
    // lie Discord a CE compte plutot que d'en (re)creer/retrouver un autre.
    const existingToken = req.cookies?.['redlakes_token'];
    const existingUser = existingToken
      ? await this.auth.getMe(existingToken)
      : null;

    try {
      if (existingUser) {
        await this.auth.linkDiscordAccount(existingUser.id, code);
        const dest = existingUser.onboardedAt ? '/dashboard' : '/bienvenue';
        return res.redirect(`${webUrl}${dest}`);
      }

      // Aucune session : on ne se connecte plus par Discord (retire le
      // 15/12/2026). Discord se lie seulement a un compte deja connecte
      // par pseudo + mot de passe.
      return res.redirect(`${webUrl}/connexion?error=discord_session_required`);
    } catch (err) {
      const msg =
        err instanceof BadRequestException ||
        err instanceof UnauthorizedException
          ? err.message
          : 'DISCORD_OAUTH_FAILED';

      const code = msg.includes('DISCORD_ALREADY_LINKED')
        ? 'discord_already_linked'
        : msg.includes('DISCORD_NOT_GUILD_MEMBER')
          ? 'discord_not_member'
          : msg.includes('DISCORD_NOT_LINKED')
            ? 'discord_not_linked'
            : msg.includes('DISCORD_NOT_CONFIGURED')
              ? 'discord_not_configured'
              : msg.includes('DISCORD_OAUTH_FAILED')
                ? 'discord_oauth_failed'
                : 'discord_oauth_failed';

      return res.redirect(`${webUrl}/connexion?error=${code}`);
    }
  }

  @Post('dev-login')
  async devLogin(
    @Body('username') username: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!username?.trim()) {
      throw new UnauthorizedException('Pseudo Minecraft requis');
    }
    const user = await this.auth.devLogin(username.trim());
    const token = await this.auth.createSession(user.id);
    this.setSessionCookie(res, token);
    return { success: true, user: { username: user.minecraftUsername } };
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.register(dto.username, dto.password);
    const token = await this.auth.createSession(user.id);
    this.setSessionCookie(res, token);
    return { success: true, user: { username: user.username } };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.login(dto.username, dto.password);
    const token = await this.auth.createSession(user.id);
    this.setSessionCookie(res, token);
    return { success: true, user: { username: user.username } };
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.auth.forgotPassword(dto.username);
    return { success: true };
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userId = await this.auth.resetPassword(dto.token, dto.password);
    const token = await this.auth.createSession(userId);
    this.setSessionCookie(res, token);
    return { success: true };
  }

  @Patch('set-password')
  @UseGuards(AuthGuard)
  async setPassword(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: SetPasswordDto,
  ) {
    await this.auth.setPassword(
      req.user.id,
      dto.password,
      dto.username,
      dto.currentPassword,
    );
    return { success: true };
  }

  @Get('me')
  async me(@Req() req: Request) {
    const token = req.cookies?.['redlakes_token'];
    if (!token) return { authenticated: false };
    const user = await this.auth.getMe(token);
    if (!user) return { authenticated: false };
    return {
      authenticated: true,
      user: {
        id: user.id,
        username: user.minecraftUsername,
        redlakesUsername: user.username,
        displayName: user.discordUsername ?? user.minecraftUsername ?? user.username,
        uuid: user.minecraftUuid,
        avatarUrl: user.avatarUrl,
        role: user.role,
        staffRank: user.staffRank,
        discordLinked: !!user.discordId,
        discordUsername: user.discordUsername,
        hasPassword: !!user.passwordHash,
        activeCharacter: user.activeCharacter,
        onboarded: !!user.onboardedAt,
      },
    };
  }

  @Post('onboarding/complete')
  @UseGuards(AuthGuard)
  async completeOnboarding(@Req() req: Request & { user: { id: string } }) {
    return this.auth.completeOnboarding(req.user.id);
  }

  /** Relie le compte connecté au compte Minecraft qui a reçu ce code en jeu. */
  @Post('minecraft/link')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(AuthGuard)
  async linkMinecraft(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: LinkMinecraftDto,
  ) {
    return this.minecraftLink.link(req.user.id, dto.code);
  }

  @Post('discord/code')
  @UseGuards(AuthGuard)
  async discordLinkCode(@Req() req: Request & { user: { id: string } }) {
    return this.sync.createDiscordLinkCode(req.user.id);
  }

  @Post('discord/unlink')
  @UseGuards(AuthGuard)
  async discordUnlink(@Req() req: Request & { user: { id: string } }) {
    return this.sync.unlinkDiscord(req.user.id);
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.['redlakes_token'];
    if (token) await this.auth.logout(token);
    res.clearCookie('redlakes_token');
    return { success: true };
  }

  private setSessionCookie(res: Response, token: string) {
    res.cookie('redlakes_token', token, {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
