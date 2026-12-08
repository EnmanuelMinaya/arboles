import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import type { DataSource } from 'typeorm';
import { User } from '../../src/database/entities/index.js';

export async function createUser(
  dataSource: DataSource,
  overrides: Partial<User> = {},
): Promise<User> {
  const unique = randomUUID();
  return dataSource.getRepository(User).save({
    googleSub: `google-sub-${unique}`,
    email: `user-${unique}@example.com`,
    name: 'Test User',
    isAdmin: false,
    ...overrides,
  });
}

/** Mints a bearer access token for the user without going through sign-in. */
export async function tokenFor(
  app: INestApplication,
  user: Pick<User, 'id'>,
): Promise<string> {
  const { accessToken } = await app.get(TokenService).issue(user.id);
  return accessToken;
}

/**
 * Empties every table in the public schema except the migrations table and
 * PostGIS metadata. Discovered dynamically so later phases' tables
 * (refresh_tokens, ...) are covered without edits.
 */
export async function truncateAll(dataSource: DataSource): Promise<void> {
  const rows: { tablename: string }[] = await dataSource.query(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public'
       AND tablename NOT IN ('typeorm_migrations', 'spatial_ref_sys')`,
  );
  if (rows.length === 0) return;
  const list = rows.map((r) => `"${r.tablename}"`).join(', ');
  await dataSource.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}
