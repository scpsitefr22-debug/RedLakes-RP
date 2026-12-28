import { Module } from '@nestjs/common';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { TransmissionsController } from './transmissions.controller';
import { TransmissionService } from './transmission.service';
import { DiscordService } from './discord.service';
import { MinecraftLinkService } from './minecraft-link.service';
import { ApiKeyGuard } from './api-key.guard';
import { GradesModule } from '../grades/grades.module';
import { FactionsModule } from '../factions/factions.module';

@Module({
  imports: [GradesModule, FactionsModule],
  controllers: [SyncController, TransmissionsController],
  providers: [
    SyncService,
    DiscordService,
    TransmissionService,
    MinecraftLinkService,
    ApiKeyGuard,
  ],
  exports: [
    SyncService,
    DiscordService,
    TransmissionService,
    MinecraftLinkService,
  ],
})
export class SyncModule {}
