import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tree } from '../database/entities/index.js';

/** Data access for trees. Soft-deleted trees are excluded by default. */
@Injectable()
export class TreesRepository {
  constructor(
    @InjectRepository(Tree) private readonly repository: Repository<Tree>,
  ) {}

  findAll(): Promise<Tree[]> {
    return this.repository.find({ order: { createdAt: 'ASC' } });
  }
}
