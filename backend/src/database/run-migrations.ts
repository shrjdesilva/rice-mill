import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { typeOrmDataSourceConfig } from './typeorm.config.js';

const dataSource = new DataSource({
  ...typeOrmDataSourceConfig,
  synchronize: false,
  migrationsRun: false,
});

try {
  await dataSource.initialize();
  const migrations = await dataSource.runMigrations({ transaction: 'all' });
  console.log(`Applied ${migrations.length} migration(s).`);
} finally {
  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }
}
