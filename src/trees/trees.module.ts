import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tree } from '../database/entities/index.js';
import { TreesController } from './trees.controller.js';
import { TreesRepository } from './trees.repository.js';
import { TreesService } from './trees.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Tree])],
  controllers: [TreesController],
  providers: [TreesService, TreesRepository],
})
export class TreesModule {}
