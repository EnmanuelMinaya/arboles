import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Point,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { DeviceCheckOverride } from './enums.js';
import { Species } from './species.entity.js';
import { TreeReport } from './tree-report.entity.js';
import { UserTreeVisit } from './user-tree-visit.entity.js';

/**
 * A real tree on the map.
 *
 * Trees are only ever soft-deleted (deleted_at). Visits to a deleted tree are
 * kept and still count toward stats and achievements, so queries that build
 * the visited list, stats or achievements must use `withDeleted: true`
 * (or `.withDeleted()` on a query builder). Hard deletes are blocked by the
 * RESTRICT foreign keys from visits and reports.
 *
 * Moving a tree (editing `location`) leaves existing visits untouched.
 */
@Entity({ name: 'trees' })
export class Tree {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_trees_species_id')
  @Column({ name: 'species_id', type: 'uuid' })
  speciesId!: string;

  @ManyToOne(() => Species, (species) => species.trees, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'species_id' })
  species?: Relation<Species>;

  /**
   * GeoJSON point in WGS 84; coordinates are [longitude, latitude].
   * Stored as geography so ST_DWithin(location, point, 20) is in metres.
   */
  @Index('idx_trees_location', { spatial: true })
  @Column({ type: 'geography', spatialFeatureType: 'Point', srid: 4326 })
  location!: Point;

  /** Admin override for device check; 'none' means follow player reports. */
  @Column({
    name: 'device_check_override',
    type: 'enum',
    enum: DeviceCheckOverride,
    enumName: 'device_check_override',
    default: DeviceCheckOverride.None,
  })
  deviceCheckOverride!: DeviceCheckOverride;

  /**
   * Effective flag the visit service checks. Maintained by the application:
   * force_on → true, force_off → false, none → true once the number of
   * distinct players with a non-dismissed bad_reception report reaches the
   * configured threshold (2 or 3 at launch, set in app config, not here).
   */
  @Column({ name: 'allow_device_check', type: 'boolean', default: false })
  allowDeviceCheck!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @OneToMany(() => UserTreeVisit, (visit) => visit.tree)
  visits?: Relation<UserTreeVisit[]>;

  @OneToMany(() => TreeReport, (report) => report.tree)
  reports?: Relation<TreeReport[]>;
}
