import type { Tree } from '../../database/entities/index.js';

/**
 * A tree as shown on the map. Species details are deliberately left out:
 * they may only be returned for trees the player has visited.
 */
export class TreeResponseDto {
  id!: string;
  latitude!: number;
  longitude!: number;
  allowDeviceCheck!: boolean;

  static fromEntity(tree: Tree): TreeResponseDto {
    // GeoJSON coordinates are [longitude, latitude].
    const [longitude, latitude] = tree.location.coordinates;
    return Object.assign(new TreeResponseDto(), {
      id: tree.id,
      latitude,
      longitude,
      allowDeviceCheck: tree.allowDeviceCheck,
    });
  }
}
