import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { User } from './user.entity.js';

/**
 * A revoked refresh-token family. Kept apart from refresh_tokens so the
 * revocation also covers tokens of the family saved after it. user_id and
 * expires_at are filled from the family's tokens (null if the family had none
 * yet); rows are pruned once the family's absolute lifetime has passed.
 */
@Entity({ name: 'refresh_token_family_revocations' })
export class RefreshTokenFamilyRevocation {
  @PrimaryColumn({ name: 'family_id', type: 'varchar', length: 64 })
  familyId!: string;

  @Index('idx_refresh_token_family_revocations_user_id')
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  /** The family's familyExpiresAt, after which the revocation is moot. */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;
}
