import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Species } from './species.entity.js';
import { UserAchievement } from './user-achievement.entity.js';

/**
 * A badge for discovering `required_count` trees of one species.
 * Badge only in v1: no points or other rewards.
 *
 * Progress counts the player's visits to trees of the species including
 * soft-deleted trees, because visits to deleted trees still count.
 */
@Entity({ name: 'achievements' })
@Unique('uq_achievements_species_required_count', ['speciesId', 'requiredCount'])
@Check('chk_achievements_required_count', '"required_count" >= 1')
export class Achievement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'species_id', type: 'uuid' })
  speciesId!: string;

  @ManyToOne(() => Species, (species) => species.achievements, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'species_id' })
  species?: Relation<Species>;

  @Column({ name: 'required_count', type: 'integer' })
  requiredCount!: number;

  @Column({ name: 'name_en', type: 'varchar', length: 200 })
  nameEn!: string;

  @Column({ name: 'name_es', type: 'varchar', length: 200 })
  nameEs!: string;

  @Column({ name: 'description_en', type: 'text' })
  descriptionEn!: string;

  @Column({ name: 'description_es', type: 'text' })
  descriptionEs!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => UserAchievement, (ua) => ua.achievement)
  unlockedBy?: Relation<UserAchievement[]>;
}
