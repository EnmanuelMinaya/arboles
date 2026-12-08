import { envSchema } from './env.schema.js';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'a'.repeat(32),
  GOOGLE_CLIENT_IDS: 'web.apps.googleusercontent.com',
};

describe('envSchema', () => {
  it('accepts a 32-byte secret and one client id', () => {
    expect(envSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a 31-byte JWT_SECRET', () => {
    const result = envSchema.safeParse({
      ...valid,
      JWT_SECRET: 'a'.repeat(31),
    });
    expect(result.success).toBe(false);
  });

  it('rejects a missing JWT_SECRET', () => {
    const { JWT_SECRET: _omit, ...rest } = valid;
    expect(envSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects an empty GOOGLE_CLIENT_IDS', () => {
    const result = envSchema.safeParse({ ...valid, GOOGLE_CLIENT_IDS: '' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing DATABASE_URL', () => {
    const { DATABASE_URL: _omit, ...rest } = valid;
    expect(envSchema.safeParse(rest).success).toBe(false);
  });

  it('applies the TTL defaults', () => {
    const result = envSchema.parse(valid);
    expect(result.AUTH_ACCESS_TTL).toBe('15m');
    expect(result.AUTH_REFRESH_TTL).toBe('60d');
  });

  it('keeps explicit TTLs', () => {
    const result = envSchema.parse({
      ...valid,
      AUTH_ACCESS_TTL: '5m',
      AUTH_REFRESH_TTL: '7d',
    });
    expect(result.AUTH_ACCESS_TTL).toBe('5m');
    expect(result.AUTH_REFRESH_TTL).toBe('7d');
  });
});
