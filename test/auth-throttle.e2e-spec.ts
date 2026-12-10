import request from 'supertest';
import { UnauthorizedException } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { GoogleIdTokenVerifier } from '../src/auth/google/google-id-token.verifier.js';
import { truncateAll } from './utils/factories.js';

// Throttle settings are read from env when the app boots. vitest.config.e2e.ts
// sets AUTH_THROTTLE_LIMIT=1000 for the general suite; this file runs in its own
// module context, so it lowers the limit BEFORE dynamically importing the app.
describe('Auth throttling (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    process.env.AUTH_THROTTLE_LIMIT = '10';
    process.env.AUTH_THROTTLE_TTL = '1m';
    const { createTestApp } = await import('./utils/test-app.js');
    ({ app, dataSource } = await createTestApp([
      {
        provide: GoogleIdTokenVerifier,
        useValue: {
          verify: vi.fn(async () => {
            throw new UnauthorizedException('Invalid Google ID token');
          }),
        },
      },
    ]));
    await truncateAll(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('the 11th POST /auth/google within the window is 429', async () => {
    const send = () =>
      request(app.getHttpServer())
        .post('/auth/google')
        .send({ idToken: 'bad' });
    for (let i = 0; i < 10; i++) {
      await send().expect(401);
    }
    await send().expect(429);
  });
});
