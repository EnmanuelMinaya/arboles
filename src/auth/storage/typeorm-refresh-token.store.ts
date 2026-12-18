import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

interface Row {
  id: string;
  family_id: string;
  user_id: string;
  created_at: Date;
  expires_at: Date;
  family_expires_at: Date;
  used_at: Date | null;
  claims: Record<string, unknown> | null;
}

@Injectable()
export class TypeOrmRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const rows: Row[] = await this.dataSource.query(
      `SELECT id, family_id, user_id, created_at, expires_at, family_expires_at, used_at, claims
       FROM refresh_tokens WHERE id = $1`,
      [id],
    );
    const row = rows[0];
    if (!row) return undefined;
    const record: RefreshTokenRecord = {
      id: row.id,
      familyId: row.family_id,
      userId: row.user_id,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      familyExpiresAt: row.family_expires_at,
    };
    if (row.used_at) record.usedAt = row.used_at;
    if (row.claims) record.claims = row.claims;
    return record;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      // Prune by the record's clock (TokenService's), not the database's.
      await manager.query(
        `DELETE FROM refresh_tokens WHERE family_expires_at < $1`,
        [record.createdAt],
      );
      await manager.query(
        `DELETE FROM refresh_token_family_revocations WHERE expires_at < $1`,
        [record.createdAt],
      );
      await manager.query(
        `INSERT INTO refresh_tokens
           (id, family_id, user_id, created_at, expires_at, family_expires_at, used_at, claims)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          record.id,
          record.familyId,
          record.userId,
          record.createdAt,
          record.expiresAt,
          record.familyExpiresAt,
          record.usedAt ?? null,
          record.claims ? JSON.stringify(record.claims) : null,
        ],
      );
      // A revocation made before the family had tokens learns its owner/expiry.
      await manager.query(
        `UPDATE refresh_token_family_revocations
         SET user_id = $2, expires_at = $3
         WHERE family_id = $1 AND (user_id IS NULL OR expires_at IS NULL)`,
        [record.familyId, record.userId, record.familyExpiresAt],
      );
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result: [unknown[], number] = await this.dataSource.query(
      `UPDATE refresh_tokens SET used_at = $2 WHERE id = $1 AND used_at IS NULL`,
      [id, at],
    );
    return result[1] === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO refresh_token_family_revocations (family_id, user_id, expires_at)
       SELECT $1::varchar, (array_agg(user_id))[1], max(family_expires_at)
       FROM refresh_tokens WHERE family_id = $1
       ON CONFLICT (family_id) DO NOTHING`,
      [familyId],
    );
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const rows: unknown[] = await this.dataSource.query(
      `SELECT 1 FROM refresh_token_family_revocations WHERE family_id = $1`,
      [familyId],
    );
    return rows.length > 0;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO refresh_token_family_revocations (family_id, user_id, expires_at)
       SELECT family_id, $1::uuid, max(family_expires_at)
       FROM refresh_tokens WHERE user_id = $1 GROUP BY family_id
       ON CONFLICT (family_id) DO NOTHING`,
      [userId],
    );
  }
}
