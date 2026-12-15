import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GradesModule } from '../grades/grades.module';
import { FactionManagementController } from './faction-management.controller';
import { FactionManagementService } from './faction-management.service';

@Module({
  imports: [forwardRef(() => AuthModule), GradesModule],
  controllers: [FactionManagementController],
  providers: [FactionManagementService],
})
export class FactionManagementModule {}
