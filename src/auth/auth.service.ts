import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RefreshTokenError, TokenService } from '@nestjs/authentication';
import { UsersRepository } from '../users/users.repository.js';
import { MeResponseDto } from '../users/dto/me-response.dto.js';
import { GoogleIdTokenVerifier } from './google/google-id-token.verifier.js';

export type TokenPairResponse = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
};

export type GoogleSignInResponse = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  isNewUser: boolean;
  user: MeResponseDto;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly verifier: GoogleIdTokenVerifier,
    private readonly users: UsersRepository,
    private readonly tokens: TokenService,
  ) {}

  async signInWithGoogle(idToken: string): Promise<GoogleSignInResponse> {
    const identity = await this.verifier.verify(idToken);
    const { user, created } = await this.users.upsertFromGoogle(identity);
    const { accessToken, expiresIn, refreshToken } = await this.tokens.issue(
      user.id,
    );
    return {
      accessToken,
      expiresIn,
      refreshToken,
      isNewUser: created,
      user: MeResponseDto.fromEntity(user),
    };
  }

  async refresh(refreshToken: string): Promise<TokenPairResponse> {
    try {
      const {
        accessToken,
        expiresIn,
        refreshToken: next,
      } = await this.tokens.refresh(refreshToken);
      return { accessToken, expiresIn, refreshToken: next };
    } catch (error) {
      if (error instanceof RefreshTokenError) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      throw error;
    }
  }

  /** Always resolves: unknown tokens are not revealed (RFC 7009). */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }
}
