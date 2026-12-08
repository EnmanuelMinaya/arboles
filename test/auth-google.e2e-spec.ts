import request from 'supertest';
import { UnauthorizedException } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { GoogleIdTokenVerifier } from '../src/auth/google/google-id-token.verifier.js';
import { User } from '../src/database/entities/index.js';
import { UsersRepository } from '../src/users/users.repository.js';
import { truncateAll } from './utils/factories.js';
import { createTestApp } from './utils/test-app.js';

const identities: Record<string, { sub: string; email: string; name: string }> =
  {
    'valid-token-1': { sub: 'sub-1', email: 'one@example.com', name: 'One' },
    'valid-token-1-new-email': {
      sub: 'sub-1',
      email: 'one-new@example.com',
      name: 'One Renamed',
    },
    'long-name': {
      sub: 'sub-long',
      email: 'long@example.com',
      name: 'n'.repeat(250),
    },
  };

describe('POST /auth/google (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const verify = vi.fn(async (token: string) => {
    const identity = identities[token];
    if (!identity) throw new UnauthorizedException('Invalid Google ID token');
    return identity;
  });

  const signIn = (idToken: string) =>
    request(app.getHttpServer()).post('/auth/google').send({ idToken });

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp([
      { provide: GoogleIdTokenVerifier, useValue: { verify } },
    ]));
  });

  beforeEach(async () => {
    await truncateAll(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('first sign-in creates a user and returns the full response shape', async () => {
    const res = await signIn('valid-token-1').expect(200);
    expect(Object.keys(res.body).sort()).toEqual(
      ['accessToken', 'expiresIn', 'isNewUser', 'refreshToken', 'user'].sort(),
    );
    expect(typeof res.body.accessToken).toBe('string');
    expect(typeof res.body.refreshToken).toBe('string');
    expect(typeof res.body.expiresIn).toBe('number');
    expect(res.body.isNewUser).toBe(true);
    expect(Object.keys(res.body.user).sort()).toEqual(
      ['createdAt', 'email', 'id', 'isAdmin', 'name'].sort(),
    );
    expect(res.body.user).toMatchObject({
      email: 'one@example.com',
      name: 'One',
      isAdmin: false,
    });
    const rows = await dataSource.getRepository(User).find();
    expect(rows).toHaveLength(1);
    expect(rows[0].googleSub).toBe('sub-1');
    expect(rows[0].id).toBe(res.body.user.id);
  });

  it('second sign-in with the same sub updates the email and is not new', async () => {
    const first = await signIn('valid-token-1').expect(200);
    const second = await signIn('valid-token-1-new-email').expect(200);
    expect(second.body.isNewUser).toBe(false);
    expect(second.body.user.id).toBe(first.body.user.id);
    expect(second.body.user.email).toBe('one-new@example.com');
    const rows = await dataSource.getRepository(User).find();
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe('one-new@example.com');
  });

  it('the returned access token works on GET /trees', async () => {
    const { body } = await signIn('valid-token-1').expect(200);
    await request(app.getHttpServer())
      .get('/trees')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .expect(200);
  });

  it('an invalid ID token is 401', async () => {
    const res = await signIn('bad').expect(401);
    expect(res.body.message).toBe('Invalid Google ID token');
    expect(await dataSource.getRepository(User).count()).toBe(0);
  });

  it('a missing body is 400', async () => {
    await request(app.getHttpServer()).post('/auth/google').expect(400);
  });

  it('an empty idToken is 400', async () => {
    await signIn('').expect(400);
  });

  it('a 4097-character idToken is 400', async () => {
    await signIn('x'.repeat(4097)).expect(400);
  });

  it('a non-string idToken is 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/google')
      .send({ idToken: 123 })
      .expect(400);
  });

  it('is_admin set in the DB survives a re-sign-in', async () => {
    await signIn('valid-token-1').expect(200);
    await dataSource.query(`UPDATE users SET is_admin = true`);
    const res = await signIn('valid-token-1-new-email').expect(200);
    expect(res.body.user.isAdmin).toBe(true);
    const [row] = await dataSource.getRepository(User).find();
    expect(row.isAdmin).toBe(true);
  });

  it('two concurrent first sign-ins produce exactly one row and no 500s', async () => {
    const results = await Promise.all([
      signIn('valid-token-1'),
      signIn('valid-token-1'),
      signIn('valid-token-1'),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await dataSource.getRepository(User).count()).toBe(1);
    const ids = new Set(results.map((r) => r.body.user.id));
    expect(ids.size).toBe(1);
    expect(results.filter((r) => r.body.isNewUser === true)).toHaveLength(1);
  });

  it('stores a 250-character name truncated to 200', async () => {
    const res = await signIn('long-name').expect(200);
    expect(res.body.user.name).toHaveLength(200);
    const [row] = await dataSource.getRepository(User).find();
    expect(row.name).toBe('n'.repeat(200));
  });
});

describe('UsersRepository.upsertFromGoogle (DB-backed)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let repo: UsersRepository;

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
    repo = app.get(UsersRepository);
  });

  beforeEach(async () => {
    await truncateAll(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('inserts with created=true, then updates with created=false', async () => {
    const a = await repo.upsertFromGoogle({
      sub: 's1',
      email: 'a@example.com',
      name: 'A',
    });
    expect(a.created).toBe(true);
    expect(a.user.id).toEqual(expect.any(String));
    expect(a.user.isAdmin).toBe(false);
    expect(a.user.createdAt).toBeInstanceOf(Date);
    const b = await repo.upsertFromGoogle({
      sub: 's1',
      email: 'b@example.com',
      name: 'B',
    });
    expect(b.created).toBe(false);
    expect(b.user).toMatchObject({
      id: a.user.id,
      email: 'b@example.com',
      name: 'B',
    });
  });

  it('truncates name to 200 and email to 320 characters', async () => {
    const email = `${'e'.repeat(330)}@example.com`;
    const { user } = await repo.upsertFromGoogle({
      sub: 's2',
      email,
      name: 'n'.repeat(250),
    });
    expect(user.name).toHaveLength(200);
    expect(user.email).toHaveLength(320);
    expect(user.email).toBe(email.slice(0, 320));
  });

  it('never changes is_admin', async () => {
    await repo.upsertFromGoogle({
      sub: 's3',
      email: 'c@example.com',
      name: 'C',
    });
    await dataSource.query(
      `UPDATE users SET is_admin = true WHERE google_sub = 's3'`,
    );
    const { user, created } = await repo.upsertFromGoogle({
      sub: 's3',
      email: 'c2@example.com',
      name: 'C2',
    });
    expect(created).toBe(false);
    expect(user.isAdmin).toBe(true);
  });
});
