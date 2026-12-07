import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source.js';

export const databaseConfig: TypeOrmModuleOptions = dataSourceOptions;