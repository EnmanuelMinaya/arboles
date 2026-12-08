import { Controller, Get } from '@nestjs/common';
import { TreeResponseDto } from './dto/tree-response.dto.js';
import { TreesService } from './trees.service.js';

@Controller('trees')
export class TreesController {
  constructor(private readonly treesService: TreesService) {}

  @Get()
  findAll(): Promise<TreeResponseDto[]> {
    return this.treesService.findAll();
  }
}
