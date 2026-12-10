import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import type { Env } from '../../config/env.schema.js';

export type GoogleIdentity = { sub: string; email: string; name: string };

/** Verifies Google ID tokens against the configured client IDs. */
@Injectable()
export class GoogleIdTokenVerifier {
  private readonly client = new OAuth2Client();
  private readonly audience: string[];

  constructor(config: ConfigService<Env, true>) {
    this.audience = config
      .get('GOOGLE_CLIENT_IDS', { infer: true })
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
  }

  async verify(idToken: string): Promise<GoogleIdentity> {
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.audience,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || payload.email_verified !== true) {
        throw new Error('incomplete payload');
      }
      const name = payload.name?.trim();
      return {
        sub: payload.sub,
        email: payload.email,
        name: name ? name : payload.email.split('@')[0],
      };
    } catch {
      throw new UnauthorizedException('Invalid Google ID token');
    }
  }
}
