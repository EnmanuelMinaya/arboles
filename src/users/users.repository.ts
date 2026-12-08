import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/index.js';
import type { GoogleIdentity } from '../auth/google/google-id-token.verifier.js';

type UpsertRow = {
  id: string;
  google_sub: string;
  email: string;
  name: string;
  is_admin: boolean;
  created_at: Date | string;
  created: boolean;
};

/** Data access for users. */
@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User) private readonly repository: Repository<User>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByGoogleSub(sub: string): Promise<User | null> {
    return this.repository.findOne({ where: { googleSub: sub } });
  }

  /** Race-safe create-or-update by Google subject; never touches is_admin. */
  async upsertFromGoogle(
    identity: GoogleIdentity,
  ): Promise<{ user: User; created: boolean }> {
    const rows: UpsertRow[] = await this.repository.query(
      `INSERT INTO users (google_sub, email, name) VALUES ($1, $2, $3)
       ON CONFLICT (google_sub) DO UPDATE
         SET email = EXCLUDED.email, name = EXCLUDED.name
       RETURNING id, google_sub, email, name, is_admin, created_at,
         (xmax = 0) AS created`,
      [identity.sub, identity.email.slice(0, 320), identity.name.slice(0, 200)],
    );
    const row = rows[0];
    const user = Object.assign(new User(), {
      id: row.id,
      googleSub: row.google_sub,
      email: row.email,
      name: row.name,
      isAdmin: row.is_admin,
      createdAt: new Date(row.created_at),
    });
    return { user, created: row.created };
  }
}
