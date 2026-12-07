import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitExtensions1796328995840 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Intentional no-op: dropping PostGIS could destroy spatial data, and other schemas may rely on it.
  }
}
