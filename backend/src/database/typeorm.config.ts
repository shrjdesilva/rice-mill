import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

const dataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'rice_mill_erp',
  entities: [__dirname + '/../modules/**/*.entity.js', __dirname + '/../common/**/*.entity.js'],
  migrations: [__dirname + '/../database/migrations/*.js'],
  migrationsTableName: 'migrations',
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  timezone: 'Z',
  charset: 'utf8mb4',
  dropSchema: false,
  extra: {
    allowPublicKeyRetrieval: true,
  },
} satisfies DataSourceOptions;

export const typeOrmDataSourceConfig: DataSourceOptions = dataSourceOptions;
export const typeOrmConfig: TypeOrmModuleOptions = {
  ...dataSourceOptions,
  keepConnectionAlive: true,
};
