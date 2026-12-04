import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Tree } from './tree.entity.js';
import { User } from './user.entity.js';

/**
 * One row per player and tree: the only visit history kept (no location
 * trail). The first visit inserts the row; every revisit updates
 * last_visited_at and visit_count.
 *
 * The visited list is ordered by last_visited_at, most recent first, which the
 * (user_id, last_visited_at) index serves.
 */
@Entity({ name: 'user_tree_visits' })
@Index('idx_user_tree_visits_user_last_visited', ['userId', 'lastVisitedAt'])
@Check('chk_user_tree_visits_dates', '"first_visited_at" <= "last_visited_at"')
@Check('chk_user_tree_visits_count', '"visit_count" >= 1')
export class UserTreeVisit {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Index('idx_user_tree_visits_tree_id')
  @PrimaryColumn({ name: 'tree_id', type: 'uuid' })
  treeId!: string;

  @ManyToOne(() => User, (user) => user.visits, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  /** RESTRICT: trees are soft-deleted, so visits are never orphaned. */
  @ManyToOne(() => Tree, (tree) => tree.visits, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tree_id' })
  tree?: Relation<Tree>;

  @Column({ name: 'first_visited_at', type: 'timestamptz' })
  firstVisitedAt!: Date;

  @Column({ name: 'last_visited_at', type: 'timestamptz' })
  lastVisitedAt!: Date;

  @Column({ name: 'visit_count', type: 'integer', default: 1 })
  visitCount!: number;
}
