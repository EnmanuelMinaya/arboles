import {
  Column,
  CreateDateColumn,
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
 * Idempotency record for visits validated on the device (poor-reception trees)
 * and synced later. The app generates a UUID per queued visit; a retried sync
 * finds the existing (user_id, client_event_id) row and is ignored, so
 * visit_count and last_visited_at are not applied twice.
 *
 * Stores no coordinates, only that the visit event was processed.
 */
@Entity({ name: 'processed_visit_events' })
export class ProcessedVisitEvent {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @PrimaryColumn({ name: 'client_event_id', type: 'uuid' })
  clientEventId!: string;

  @Index('idx_processed_visit_events_tree_id')
  @Column({ name: 'tree_id', type: 'uuid' })
  treeId!: string;

  @ManyToOne(() => User, (user) => user.processedVisitEvents, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @ManyToOne(() => Tree, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tree_id' })
  tree?: Relation<Tree>;

  /** When the visit happened on the device (used as the visit time). */
  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;

  /** When the server accepted the synced event. */
  @CreateDateColumn({ name: 'processed_at', type: 'timestamptz' })
  processedAt!: Date;
}
