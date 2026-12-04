import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ProcessedVisitEvent } from './processed-visit-event.entity.js';
import { TreeReport } from './tree-report.entity.js';
import { UserAchievement } from './user-achievement.entity.js';
import { UserTreeVisit } from './user-tree-visit.entity.js';

/**
 * A player (or admin) signed in with Google.
 *
 * Account deletion is a hard delete of this row. Every table that belongs to
 * the user cascades (visits, processed visit events, reports, achievements);
 * reports this user resolved as an admin keep their row with resolved_by set
 * to NULL.
 */
@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Google account subject ("sub" claim). The stable identity, unlike email. */
  @Index('uq_users_google_sub', { unique: true })
  @Column({ name: 'google_sub', type: 'varchar', length: 255 })
  googleSub!: string;

  @Column({ type: 'varchar', length: 320 })
  email!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  /** Set manually in the database; there is a single admin tier. */
  @Column({ name: 'is_admin', type: 'boolean', default: false })
  isAdmin!: boolean;

  /** Shown on the profile as the join date. */
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @OneToMany(() => UserTreeVisit, (visit) => visit.user)
  visits?: Relation<UserTreeVisit[]>;

  @OneToMany(() => ProcessedVisitEvent, (event) => event.user)
  processedVisitEvents?: Relation<ProcessedVisitEvent[]>;

  @OneToMany(() => TreeReport, (report) => report.user)
  reports?: Relation<TreeReport[]>;

  @OneToMany(() => UserAchievement, (ua) => ua.user)
  achievements?: Relation<UserAchievement[]>;
}
