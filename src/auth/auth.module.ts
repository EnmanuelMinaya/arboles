import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import type { Env } from '../config/env.schema.js';
import { UsersModule } from '../users/users.module.js';
import { JwtAuth } from './jwt-auth.provider.js';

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
    UsersModule,
  ],
  providers: [JwtAuth],
})
export class AuthModule {}
