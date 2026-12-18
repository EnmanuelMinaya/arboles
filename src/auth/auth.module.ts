import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import type { Env } from '../config/env.schema.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { GoogleIdTokenVerifier } from './google/google-id-token.verifier.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { TypeOrmRefreshTokenStore } from './storage/typeorm-refresh-token.store.js';
import { parseTtlToMs } from './parse-ttl.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          ttl: config.get('AUTH_ACCESS_TTL', { infer: true }),
        },
        refreshToken: { ttl: config.get('AUTH_REFRESH_TTL', { infer: true }) },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => [
        {
          limit: config.get('AUTH_THROTTLE_LIMIT', { infer: true }),
          ttl: parseTtlToMs(config.get('AUTH_THROTTLE_TTL', { infer: true })),
        },
      ],
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    JwtAuth,
    TypeOrmRefreshTokenStore,
    AuthService,
    GoogleIdTokenVerifier,
  ],
})
export class AuthModule {}
