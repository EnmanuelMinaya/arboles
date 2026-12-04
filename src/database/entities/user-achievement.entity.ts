import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { Achievement } from './achievement.entity.js';
import { User } from './user.entity.js';

/** A badge a player has unlocked. Removed with the user or the achievement. */
@Entity({ name: 'user_achievements' })
export class UserAchievement {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Index('idx_user_achievements_achievement_id')
  @PrimaryColumn({ name: 'achievement_id', type: 'uuid' })
  achievementId!: string;

  @ManyToOne(() => User, (user) => user.achievements, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @ManyToOne(() => Achievement, (achievement) => achievement.unlockedBy, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'achievement_id' })
  achievement?: Relation<Achievement>;

  @CreateDateColumn({ name: 'unlocked_at', type: 'timestamptz' })
  unlockedAt!: Date;
}
