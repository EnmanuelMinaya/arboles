import { Injectable } from '@nestjs/common';
import { TreeResponseDto } from './dto/tree-response.dto.js';
import { TreesRepository } from './trees.repository.js';

@Injectable()
export class TreesService {
  constructor(private readonly treesRepository: TreesRepository) {}

  async findAll(): Promise<TreeResponseDto[]> {
    const trees = await this.treesRepository.findAll();
    return trees.map((tree) => TreeResponseDto.fromEntity(tree));
  }
}
