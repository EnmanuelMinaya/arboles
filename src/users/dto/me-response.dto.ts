import type { User } from '../../database/entities/index.js';

export class MeResponseDto {
  id!: string;
  name!: string;
  email!: string;
  isAdmin!: boolean;
  createdAt!: Date;

  static fromEntity(user: User): MeResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt,
    };
  }
}
