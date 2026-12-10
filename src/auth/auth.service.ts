import { Injectable } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { UsersRepository } from '../users/users.repository.js';
import { MeResponseDto } from '../users/dto/me-response.dto.js';
import { GoogleIdTokenVerifier } from './google/google-id-token.verifier.js';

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
}
