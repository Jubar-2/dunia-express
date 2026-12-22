import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { ConditionsController } from './conditions.controller.js';
import { ConditionsRepository } from './conditions.repository.js';
import { ConditionsService } from './conditions.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [ConditionsController],
  providers: [ConditionsService, ConditionsRepository],
  exports: [ConditionsService, ConditionsRepository],
})
export class ConditionsModule {}
