import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TreeReportStatus, TreeReportType } from './enums.js';
import { Tree } from './tree.entity.js';
import { User } from './user.entity.js';

/**
 * A player's report about a tree: bad reception, wrong location, removed,
 * wrong species or other. Admins work the queue in the admin panel.
 *
 * Device-check threshold: count DISTINCT user_id with type = 'bad_reception'
 * and status <> 'dismissed' for the tree. A player can hold at most one open
 * bad_reception report per tree (partial unique index), so repeated taps do
 * not inflate the count.
 */
@Entity({ name: 'tree_reports' })
@Index('idx_tree_reports_tree_type_status', ['treeId', 'type', 'status'])
@Index('idx_tree_reports_status_created', ['status', 'createdAt'])
@Index('uq_tree_reports_open_bad_reception', ['treeId', 'userId'], {
  unique: true,
  where: `"type" = 'bad_reception' AND "status" = 'open'`,
})
@Check(
  'chk_tree_reports_comment_length',
  `"comment" IS NULL OR char_length("comment") <= 1000`,
)
export class TreeReport {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tree_id', type: 'uuid' })
  treeId!: string;

  @ManyToOne(() => Tree, (tree) => tree.reports, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'tree_id' })
  tree?: Relation<Tree>;

  /** Reporter. Deleting the account deletes their reports. */
  @Index('idx_tree_reports_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.reports, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @Column({
    type: 'enum',
    enum: TreeReportType,
    enumName: 'tree_report_type',
  })
  type!: TreeReportType;

  @Column({ type: 'text', nullable: true })
  comment!: string | null;

  @Column({
    type: 'enum',
    enum: TreeReportStatus,
    enumName: 'tree_report_status',
    default: TreeReportStatus.Open,
  })
  status!: TreeReportStatus;

  /** Admin who resolved or dismissed it; NULL if that admin is deleted. */
  @Index('idx_tree_reports_resolved_by')
  @Column({ name: 'resolved_by', type: 'uuid', nullable: true })
  resolvedById!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'resolved_by' })
  resolvedBy?: Relation<User> | null;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
