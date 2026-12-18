import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import {
  AuthService,
  type GoogleSignInResponse,
  type TokenPairResponse,
} from './auth.service.js';

const googleSignInSchema = z.object({ idToken: z.string().min(1).max(4096) });

const refreshTokenSchema = z.object({ refreshToken: z.string().min(1) });

@Public()
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('google')
  @HttpCode(200)
  google(
    @Body({ schema: googleSignInSchema })
    body: z.infer<typeof googleSignInSchema>,
  ): Promise<GoogleSignInResponse> {
    return this.auth.signInWithGoogle(body.idToken);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Body({ schema: refreshTokenSchema })
    body: z.infer<typeof refreshTokenSchema>,
  ): Promise<TokenPairResponse> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  logout(
    @Body({ schema: refreshTokenSchema })
    body: z.infer<typeof refreshTokenSchema>,
  ): Promise<void> {
    return this.auth.logout(body.refreshToken);
  }
}
