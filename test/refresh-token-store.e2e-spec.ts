import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type {
  RefreshTokenRecord,
  RefreshTokenStore,
} from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import type { DataSource } from 'typeorm';
import { TypeOrmRefreshTokenStore } from '../src/auth/storage/typeorm-refresh-token.store.js';
import { truncateAll } from './utils/factories.js';
import { createTestApp } from './utils/test-app.js';

/**
 * The package's contract suite uses opaque user ids ("user-<uuid>") with no
 * users row, while refresh_tokens.user_id is a uuid FK to users. This adapter
 * seeds one real user per contract user id and translates ids in both
 * directions; every other value and every assertion is untouched.
 */
class SeedingStore implements RefreshTokenStore {
  private readonly toReal = new Map<string, Promise<string>>();
  private readonly toContract = new Map<string, string>();

  constructor(
    private readonly inner: RefreshTokenStore,
    private readonly dataSource: DataSource,
  ) {}

  private real(contractUserId: string): Promise<string> {
    let pending = this.toReal.get(contractUserId);
    if (!pending) {
      const id = randomUUID();
      this.toContract.set(id, contractUserId);
      pending = this.dataSource
        .query(
          `INSERT INTO users (id, google_sub, email, name) VALUES ($1, $2, $3, 'Contract')`,
          [id, `contract-${id}`, `${id}@example.com`],
        )
        .then(() => id);
      this.toReal.set(contractUserId, pending);
    }
    return pending;
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const record = await this.inner.getRefreshToken(id);
    if (!record) return undefined;
    return {
      ...record,
      userId: this.toContract.get(record.userId) ?? record.userId,
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.inner.saveRefreshToken({
      ...record,
      userId: await this.real(record.userId),
    });
  }

  markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    return this.inner.markRefreshTokenUsed(id, at);
  }

  revokeRefreshTokenFamily(familyId: string): Promise<void> {
    return this.inner.revokeRefreshTokenFamily(familyId);
  }

  isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.inner.isRefreshTokenFamilyRevoked(familyId);
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.inner.revokeUserRefreshTokens(await this.real(userId));
  }
}

describe('TypeOrmRefreshTokenStore (package contract)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
  });

  beforeEach(async () => {
    await truncateAll(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  const cases = authenticationStoreContract(
    () => ({
      refreshTokens: new SeedingStore(
        app.get(TypeOrmRefreshTokenStore),
        dataSource,
      ),
    }),
    { contracts: ['refreshTokens'], concurrent: true },
  );

  for (const contractCase of cases) {
    it(contractCase.name, async () => {
      await contractCase.run();
    });
  }
});
