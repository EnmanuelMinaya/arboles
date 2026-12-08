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
    const user = { id: 'user-1' } as User;
    findById.mockResolvedValue(user);
    const provider = await build();

    await expect(provider.validate({ sub: 'user-1' } as never)).resolves.toBe(
      user,
    );
    expect(findById).toHaveBeenCalledWith('user-1');
  });

  it('returns null when the user no longer exists', async () => {
    findById.mockResolvedValue(null);
    const provider = await build();

    await expect(
      provider.validate({ sub: 'gone' } as never),
    ).resolves.toBeNull();
  });
});
