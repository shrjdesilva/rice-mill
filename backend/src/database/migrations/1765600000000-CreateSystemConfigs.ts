import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSystemConfigs1765600000000 implements MigrationInterface {
  name = 'CreateSystemConfigs1765600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`system_configs\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NULL,
        \`scope_key\` varchar(64) NOT NULL DEFAULT 'company',
        \`category\` varchar(64) NOT NULL,
        \`config_key\` varchar(120) NOT NULL,
        \`config_value\` json NOT NULL,
        \`description\` varchar(255) NULL,
        \`updated_by\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_system_configs_company_scope_key\` (\`company_id\`, \`scope_key\`, \`config_key\`),
        INDEX \`IDX_system_configs_company_category\` (\`company_id\`, \`category\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`system_configs\``);
  }
}
