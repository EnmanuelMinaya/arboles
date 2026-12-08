import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppModule } from '../../src/app.module.js';

export interface ProviderOverride {
  /** Class or injection token to replace. */
  provide: unknown;
  useValue: unknown;
}

export interface TestApp {
  app: INestApplication;
  dataSource: DataSource;
}

/**
 * Boots AppModule against DATABASE_URL (set in vitest.config.e2e.ts, with the
 * test JWT_SECRET and GOOGLE_CLIENT_IDS) and initialises it. The caller owns
 * `app.close()`.
 */
export async function createTestApp(
  overrides: ProviderOverride[] = [],
): Promise<TestApp> {
  let builder = Test.createTestingModule({ imports: [AppModule] });
  for (const { provide, useValue } of overrides) {
    builder = builder.overrideProvider(provide as never).useValue(useValue);
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  const dataSource = app.get<DataSource>(getDataSourceToken());
  return { app, dataSource };
}
