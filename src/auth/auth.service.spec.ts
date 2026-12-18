import { UnauthorizedException } from '@nestjs/common';
import { RefreshTokenError, TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { UsersRepository } from '../users/users.repository.js';
import { AuthService } from './auth.service.js';
import { GoogleIdTokenVerifier } from './google/google-id-token.verifier.js';

const identity = { sub: 'sub-1', email: 'ana@example.com', name: 'Ana' };
const user = {
  id: 'user-1',
  googleSub: 'sub-1',
  email: 'ana@example.com',
  name: 'Ana',
  isAdmin: false,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};
const tokens = { accessToken: 'at', expiresIn: 900, refreshToken: 'rt' };

describe('AuthService.signInWithGoogle', () => {
  let service: AuthService;
  let order: string[];
  const verifier = { verify: vi.fn() };
  const users = { upsertFromGoogle: vi.fn() };
  const tokenService = { issue: vi.fn() };

  beforeEach(async () => {
    order = [];
    verifier.verify.mockReset().mockImplementation(async () => {
      order.push('verify');
      return identity;
    });
    users.upsertFromGoogle.mockReset().mockImplementation(async () => {
      order.push('upsert');
      return { user, created: true };
    });
    tokenService.issue.mockReset().mockImplementation(async () => {
      order.push('issue');
      return tokens;
    });
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: GoogleIdTokenVerifier, useValue: verifier },
        { provide: UsersRepository, useValue: users },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('verifies, upserts, then issues tokens with the right arguments', async () => {
    await service.signInWithGoogle('id-token');
    expect(order).toEqual(['verify', 'upsert', 'issue']);
    expect(verifier.verify).toHaveBeenCalledWith('id-token');
    expect(users.upsertFromGoogle).toHaveBeenCalledWith(identity);
    expect(tokenService.issue).toHaveBeenCalledWith('user-1');
  });

  it('returns tokens, isNewUser and the MeResponseDto shape', async () => {
    const result = await service.signInWithGoogle('id-token');
    expect(result).toEqual({
      ...tokens,
      isNewUser: true,
      user: {
        id: 'user-1',
        name: 'Ana',
        email: 'ana@example.com',
        isAdmin: false,
        createdAt: user.createdAt,
      },
    });
  });

  it('maps created=false to isNewUser=false', async () => {
    users.upsertFromGoogle.mockResolvedValue({ user, created: false });
    const result = await service.signInWithGoogle('id-token');
    expect(result.isNewUser).toBe(false);
  });

  it('propagates a verifier error and does not upsert or issue', async () => {
    verifier.verify.mockRejectedValue(
      new UnauthorizedException('Invalid Google ID token'),
    );
    await expect(service.signInWithGoogle('bad')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(users.upsertFromGoogle).not.toHaveBeenCalled();
    expect(tokenService.issue).not.toHaveBeenCalled();
  });
});

describe('AuthService.refresh and logout', () => {
  let service: AuthService;
  const tokenService = { refresh: vi.fn(), revoke: vi.fn() };

  beforeEach(async () => {
    tokenService.refresh.mockReset();
    tokenService.revoke.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: GoogleIdTokenVerifier, useValue: {} },
        { provide: UsersRepository, useValue: {} },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('refresh returns only the token pair', async () => {
    tokenService.refresh.mockResolvedValue({ ...tokens, extra: 'x' });
    await expect(service.refresh('old')).resolves.toEqual(tokens);
    expect(tokenService.refresh).toHaveBeenCalledWith('old');
  });

  it('refresh maps a RefreshTokenError to 401', async () => {
    tokenService.refresh.mockRejectedValue(new RefreshTokenError('reused'));
    await expect(service.refresh('old')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refresh rethrows unexpected errors', async () => {
    const boom = new Error('db down');
    tokenService.refresh.mockRejectedValue(boom);
    await expect(service.refresh('old')).rejects.toBe(boom);
  });

  it('logout revokes and resolves even when the token is unknown', async () => {
    tokenService.revoke.mockResolvedValue(false);
    await expect(service.logout('garbage')).resolves.toBeUndefined();
    expect(tokenService.revoke).toHaveBeenCalledWith('garbage');
  });
});
