import 'dotenv/config';
import 'reflect-metadata';
import { resolve } from 'node:path';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { entities } from './entities/index.js';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set');
}

const isCompiled = process.argv.some((argument) =>
  /(^|[/\\])dist([/\\])/.test(argument),
);

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: databaseUrl,
  ssl:
    process.env.DATABASE_SSL === 'true'
      ? { rejectUnauthorized: true }
      : false,
  entities,
  migrations: [
    isCompiled
      ? resolve(process.cwd(), 'dist/database/migrations/*.js')
      : resolve(process.cwd(), 'src/database/migrations/*{.ts,.js}'),
  ],
  uuidExtension: 'pgcrypto',
  synchronize: false,
  migrationsTableName: 'typeorm_migrations',
};

export default new DataSource(dataSourceOptions);
