import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { AuthService, type GoogleSignInResponse } from './auth.service.js';

const googleSignInSchema = z.object({ idToken: z.string().min(1).max(4096) });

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
}
