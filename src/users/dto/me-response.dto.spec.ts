import { User } from '../../database/entities/index.js';
import { MeResponseDto } from './me-response.dto.js';

describe('MeResponseDto.fromEntity', () => {
  it('returns exactly id, name, email, isAdmin and createdAt', () => {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    const user = Object.assign(new User(), {
      id: 'u1',
      googleSub: 'secret-sub',
      name: 'Ana',
      email: 'ana@example.com',
      isAdmin: true,
      createdAt,
    });
    const dto = MeResponseDto.fromEntity(user);
    expect(Object.keys(dto).sort()).toEqual(
      ['createdAt', 'email', 'id', 'isAdmin', 'name'].sort(),
    );
    expect(dto).toEqual({
      id: 'u1',
      name: 'Ana',
      email: 'ana@example.com',
      isAdmin: true,
      createdAt,
    });
  });
});
