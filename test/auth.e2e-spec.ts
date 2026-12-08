import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { User } from '../src/database/entities/index.js';
import { createUser, tokenFor, truncateAll } from './utils/factories.js';
import { createTestApp } from './utils/test-app.js';

describe('Auth foundation (e2e)', () => {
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

  it('GET / is 200 without a token', async () => {
    await request(app.getHttpServer()).get('/').expect(200);
  });

  it('GET /trees without a token is 401 missing_credentials', async () => {
    const res = await request(app.getHttpServer()).get('/trees').expect(401);
    expect(res.body.errorCode).toBe('missing_credentials');
    expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
  });

  it('GET /trees with a garbage token is 401 with an invalid_token challenge', async () => {
    const res = await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
    expect(res.headers['www-authenticate']).toContain('invalid_token');
  });

  it('GET /trees with a valid token is 200', async () => {
    const user = await createUser(dataSource);
    const token = await tokenFor(app, user);
    const res = await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('the same token gets 401 after the user row is deleted', async () => {
    const user = await createUser(dataSource);
    const token = await tokenFor(app, user);
    await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await dataSource.getRepository(User).delete({ id: user.id });

    await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });
});
