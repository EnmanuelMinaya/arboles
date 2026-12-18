import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { GoogleIdTokenVerifier } from '../src/auth/google/google-id-token.verifier.js';
import { truncateAll } from './utils/factories.js';
import { createTestApp } from './utils/test-app.js';

const verifier = {
  provide: GoogleIdTokenVerifier,
  useValue: {
    verify: vi.fn(async () => ({
      sub: 'refresh-sub-1',
      email: 'refresh@example.com',
      name: 'Refresh User',
    })),
  },
};

interface Pair {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

describe('POST /auth/refresh and /auth/logout (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const signIn = async (target: INestApplication = app) => {
    const res = await request(target.getHttpServer())
      .post('/auth/google')
      .send({ idToken: 'any' })
      .expect(200);
    return res.body as Pair & { user: { id: string } };
  };
  const refresh = (refreshToken: unknown, target: INestApplication = app) =>
    request(target.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken });
  const logout = (refreshToken: unknown) =>
    request(app.getHttpServer()).post('/auth/logout').send({ refreshToken });

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp([verifier]));
  });

  beforeEach(async () => {
    await truncateAll(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('refresh returns a new pair whose access token works, and the old refresh token then gets 401', async () => {
    const first = await signIn();
    const res = await refresh(first.refreshToken).expect(200);
    expect(Object.keys(res.body).sort()).toEqual(
      ['accessToken', 'expiresIn', 'refreshToken'].sort(),
    );
    expect(typeof res.body.expiresIn).toBe('number');
    expect(res.body.refreshToken).not.toBe(first.refreshToken);
    await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
    await refresh(first.refreshToken).expect(401);
  });

  it('reusing a spent token revokes the family, so the newest token gets 401 too', async () => {
    const first = await signIn();
    const second = (await refresh(first.refreshToken).expect(200)).body as Pair;
    await refresh(first.refreshToken).expect(401);
    await refresh(second.refreshToken).expect(401);
  });

  it('an unknown refresh token gets 401', async () => {
    await refresh('not-a-real-token').expect(401);
  });

  it('after logout, refresh with that token gets 401', async () => {
    const { refreshToken } = await signIn();
    await logout(refreshToken).expect(204);
    await refresh(refreshToken).expect(401);
  });

  it('logout with a garbage token gets 204', async () => {
    await logout('garbage-token').expect(204);
  });

  it('refresh tokens survive an app restart', async () => {
    const { refreshToken } = await signIn();
    await app.close();
    ({ app, dataSource } = await createTestApp([verifier]));
    const res = await refresh(refreshToken).expect(200);
    expect(typeof res.body.refreshToken).toBe('string');
  });

  it('deleting the user row deletes its refresh_tokens rows', async () => {
    const { user } = await signIn();
    const before = await dataSource.query(
      'SELECT count(*)::int AS n FROM refresh_tokens WHERE user_id = $1',
      [user.id],
    );
    expect(before[0].n).toBeGreaterThan(0);
    await dataSource.query('DELETE FROM users WHERE id = $1', [user.id]);
    const after = await dataSource.query(
      'SELECT count(*)::int AS n FROM refresh_tokens',
    );
    expect(after[0].n).toBe(0);
  });

  it('the raw refresh token is not stored in plaintext in any column', async () => {
    const first = await signIn();
    const second = (await refresh(first.refreshToken).expect(200)).body as Pair;
    const rows: { doc: string }[] = await dataSource.query(
      'SELECT t::text AS doc FROM refresh_tokens t',
    );
    expect(rows.length).toBeGreaterThan(0);
    for (const { doc } of rows) {
      expect(doc).not.toContain(first.refreshToken);
      expect(doc).not.toContain(second.refreshToken);
    }
  });

  it.each([
    ['refresh', '/auth/refresh'],
    ['logout', '/auth/logout'],
  ])('%s answers 400 for a missing or empty body', async (_name, path) => {
    const server = app.getHttpServer();
    await request(server).post(path).expect(400);
    await request(server).post(path).send({}).expect(400);
    await request(server).post(path).send({ refreshToken: '' }).expect(400);
  });
});

describe('startup with NODE_ENV=production (e2e)', () => {
  it('boots AppModule with no in-memory refresh-token store', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    let app: INestApplication | undefined;
    try {
      ({ app } = await createTestApp([verifier]));
      expect(app).toBeDefined();
    } finally {
      await app?.close();
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });
});
