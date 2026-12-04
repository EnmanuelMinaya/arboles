import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Achievement } from './achievement.entity.js';
import { Tree } from './tree.entity.js';

/**
 * A tree species, managed by admins.
 * The API returns species details only for trees the player has visited.
 */
@Entity({ name: 'species' })
export class Species {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Scientific name, e.g. "Swietenia mahagoni". */
  @Index('uq_species_latin_name', { unique: true })
  @Column({ name: 'latin_name', type: 'varchar', length: 200 })
  latinName!: string;

  @Column({ name: 'name_en', type: 'varchar', length: 200 })
  nameEn!: string;

  @Column({ name: 'name_es', type: 'varchar', length: 200 })
  nameEs!: string;

  /**
   * URL of the icon uploaded through the admin panel (object storage).
   * NULL until an icon is uploaded; the app then shows a default species icon.
   */
  @Column({ name: 'icon_url', type: 'varchar', length: 2048, nullable: true })
  iconUrl!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => Tree, (tree) => tree.species)
  trees?: Relation<Tree[]>;

  @OneToMany(() => Achievement, (achievement) => achievement.species)
  achievements?: Relation<Achievement[]>;
}
