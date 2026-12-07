import { Test } from '@nestjs/testing';
import { DeviceCheckOverride, type Tree } from '../database/entities/index.js';
import { TreesRepository } from './trees.repository.js';
import { TreesService } from './trees.service.js';

const makeTree = (overrides: Partial<Tree> = {}): Tree =>
  ({
    id: 'tree-1',
    speciesId: 'species-1',
    location: { type: 'Point', coordinates: [-69.93, 18.48] },
    deviceCheckOverride: DeviceCheckOverride.None,
    allowDeviceCheck: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  }) as Tree;

describe('TreesService', () => {
  let service: TreesService;
  const repository = { findAll: vi.fn() };

  beforeEach(async () => {
    repository.findAll.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TreesService,
        { provide: TreesRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(TreesService);
  });

  it('maps GeoJSON [longitude, latitude] to latitude and longitude', async () => {
    repository.findAll.mockResolvedValue([
      makeTree({ allowDeviceCheck: true }),
    ]);

    await expect(service.findAll()).resolves.toEqual([
      {
        id: 'tree-1',
        latitude: 18.48,
        longitude: -69.93,
        allowDeviceCheck: true,
      },
    ]);
  });

  it('exposes only the response fields', async () => {
    repository.findAll.mockResolvedValue([makeTree()]);

    const [tree] = await service.findAll();

    expect(Object.keys(tree).sort()).toEqual(
      ['allowDeviceCheck', 'id', 'latitude', 'longitude'].sort(),
    );
  });

  it('returns an empty list when there are no trees', async () => {
    repository.findAll.mockResolvedValue([]);

    await expect(service.findAll()).resolves.toEqual([]);
  });
});
