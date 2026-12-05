import { Module } from '@nestjs/common';
import { CollectionService } from './collection.service.js';
import { CollectionController } from './collection.controller.js';
import { CollectionRepository } from './collection.repository.js';
import { DatabaseModule } from '../database/database.module.js';
import { CaslModule } from '../casl/casl.module.js';

@Module({
  imports: [DatabaseModule, CaslModule],
  controllers: [CollectionController],
  providers: [CollectionService, CollectionRepository],
  exports: [CollectionService, CollectionRepository],
})
export class CollectionModule {}
