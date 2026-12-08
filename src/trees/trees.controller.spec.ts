import { Test } from '@nestjs/testing';
import { TreesController } from './trees.controller.js';
import { TreesService } from './trees.service.js';

describe('TreesController', () => {
  it('returns the trees from the service', async () => {
    const trees = [
      {
        id: 'tree-1',
        latitude: 18.48,
        longitude: -69.93,
        allowDeviceCheck: false,
      },
    ];
    const service = { findAll: vi.fn().mockResolvedValue(trees) };
    const moduleRef = await Test.createTestingModule({
      controllers: [TreesController],
      providers: [{ provide: TreesService, useValue: service }],
    }).compile();

    await expect(moduleRef.get(TreesController).findAll()).resolves.toBe(trees);
    expect(service.findAll).toHaveBeenCalledOnce();
  });
});
