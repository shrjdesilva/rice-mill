import * as dotenv from 'dotenv';
dotenv.config();
export const typeOrmConfig = {
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'rice_mill_erp',
    entities: [__dirname + '/../modules/**/*.entity.ts', __dirname + '/../common/**/*.entity.ts'],
    migrations: [__dirname + '/../database/migrations/*.ts'],
    migrationsTableName: 'migrations',
    synchronize: process.env.NODE_ENV !== 'production', // Only in development
    logging: process.env.NODE_ENV === 'development',
    charset: 'utf8mb4',
    collation: 'utf8mb4_unicode_ci',
    dropSchema: false,
    keepConnectionAlive: true,
};
