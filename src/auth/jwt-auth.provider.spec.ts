import { AuthenticationModule } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { UsersRepository } from '../users/users.repository.js';
import type { User } from '../database/entities/index.js';
import { JwtAuth } from './jwt-auth.provider.js';

describe('JwtAuth.validate', () => {
  const findById = vi.fn();

  async function build(): Promise<JwtAuth> {
    const moduleRef = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: { key: 'x'.repeat(32), ttl: '15m' },
          refreshToken: { ttl: '60d' },
        }),
      ],
      providers: [
        JwtAuth,
        { provide: UsersRepository, useValue: { findById } },
      ],
    }).compile();
    return moduleRef.get(JwtAuth);
  }

  beforeEach(() => {
    findById.mockReset();
  });

  it('returns the user loaded by the token subject', async () => {
    const user = { id: '0b0f8a8e-1c2d-4e3f-8a9b-0c1d2e3f4a5b' } as User;
    findById.mockResolvedValue(user);
    const provider = await build();

    await expect(
      provider.validate({
        sub: '0b0f8a8e-1c2d-4e3f-8a9b-0c1d2e3f4a5b',
      } as never),
    ).resolves.toBe(user);
    expect(findById).toHaveBeenCalledWith(
      '0b0f8a8e-1c2d-4e3f-8a9b-0c1d2e3f4a5b',
    );
  });

  it('returns null when the user no longer exists', async () => {
    findById.mockResolvedValue(null);
    const provider = await build();

    await expect(
      provider.validate({
        sub: '0b0f8a8e-1c2d-4e3f-8a9b-0c1d2e3f4a5b',
      } as never),
    ).resolves.toBeNull();
  });

  it('returns null without querying when the subject is not a UUID', async () => {
    const provider = await build();
    await expect(
      provider.validate({ sub: 'not-a-uuid' } as never),
    ).resolves.toBeNull();
    expect(findById).not.toHaveBeenCalled();
  });
});
