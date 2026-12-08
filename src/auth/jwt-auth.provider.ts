import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../database/entities/index.js';
import { UsersRepository } from '../users/users.repository.js';

/** Bearer-token provider: loads the current user on every request. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  validate({ sub }: JwtClaims): Promise<User | null> | null {
    return sub ? this.users.findById(sub) : null;
  }
}
