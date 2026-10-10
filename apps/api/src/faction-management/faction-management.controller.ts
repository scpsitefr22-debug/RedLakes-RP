import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import {
  FactionManagementService,
  type Viewer,
} from './faction-management.service';
import {
  AssignMemberGradeDto,
  UpdateFactionDeputiesDto,
  UpdateFactionHierarchyDto,
  UpdateFactionProfileDto,
} from './dto/faction-management.dto';

type AuthedRequest = Request & { user: Viewer };

/**
 * « Ma faction » : ce que le chef et ses adjoints peuvent faire eux-mêmes.
 * Pas de @Roles ici — ce ne sont pas des comptes staff ; chaque action
 * vérifie côté service que le compte dirige bien cette faction.
 */
@Controller('faction-management')
@UseGuards(AuthGuard)
export class FactionManagementController {
  constructor(private management: FactionManagementService) {}

  @Get('mine')
  mine(@Req() req: AuthedRequest) {
    return this.management.mine(req.user);
  }

  @Get(':slug')
  overview(@Param('slug') slug: string, @Req() req: AuthedRequest) {
    return this.management.overview(slug, req.user);
  }

  @Patch(':slug/profile')
  updateProfile(
    @Param('slug') slug: string,
    @Req() req: AuthedRequest,
    @Body() dto: UpdateFactionProfileDto,
  ) {
    return this.management.updateProfile(slug, req.user, dto);
  }

  @Patch(':slug/deputies')
  updateDeputies(
    @Param('slug') slug: string,
    @Req() req: AuthedRequest,
    @Body() dto: UpdateFactionDeputiesDto,
  ) {
    return this.management.updateDeputies(slug, req.user, dto);
  }

  @Patch(':slug/hierarchy')
  updateHierarchy(
    @Param('slug') slug: string,
    @Req() req: AuthedRequest,
    @Body() dto: UpdateFactionHierarchyDto,
  ) {
    return this.management.updateHierarchy(slug, req.user, dto);
  }

  @Patch(':slug/members/:playerId/grade')
  assignMemberGrade(
    @Param('slug') slug: string,
    @Param('playerId') playerId: string,
    @Req() req: AuthedRequest,
    @Body() dto: AssignMemberGradeDto,
  ) {
    return this.management.assignMemberGrade(slug, req.user, playerId, dto);
  }
}
