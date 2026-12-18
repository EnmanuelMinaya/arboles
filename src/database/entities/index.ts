import { Achievement } from './achievement.entity.js';
import { ProcessedVisitEvent } from './processed-visit-event.entity.js';
import { RefreshTokenFamilyRevocation } from './refresh-token-family-revocation.entity.js';
import { RefreshToken } from './refresh-token.entity.js';
import { Species } from './species.entity.js';
import { TreeReport } from './tree-report.entity.js';
import { Tree } from './tree.entity.js';
import { UserAchievement } from './user-achievement.entity.js';
import { UserTreeVisit } from './user-tree-visit.entity.js';
import { User } from './user.entity.js';

export * from './enums.js';
export {
  Achievement,
  ProcessedVisitEvent,
  RefreshToken,
  RefreshTokenFamilyRevocation,
  Species,
  Tree,
  TreeReport,
  User,
  UserAchievement,
  UserTreeVisit,
};

/** Pass to the DataSource and to TypeOrmModule.forRoot({ entities }). */
export const entities = [
  User,
  Species,
  Tree,
  UserTreeVisit,
  ProcessedVisitEvent,
  TreeReport,
  Achievement,
  UserAchievement,
  RefreshToken,
  RefreshTokenFamilyRevocation,
];
