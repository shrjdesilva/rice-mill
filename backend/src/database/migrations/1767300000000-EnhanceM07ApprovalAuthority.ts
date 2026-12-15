import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM07ApprovalAuthority1767300000000 implements MigrationInterface {
  name = 'EnhanceM07ApprovalAuthority1767300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_authority_profiles (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        authority_code VARCHAR(40) NOT NULL,
        employee_id CHAR(36) NULL,
        user_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NULL,
        branch_id CHAR(36) NULL,
        department_name VARCHAR(120) NULL,
        transaction_category VARCHAR(60) NOT NULL,
        transaction_type VARCHAR(80) NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'LKR',
        min_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        max_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        max_quantity DECIMAL(18,3) NULL,
        daily_limit DECIMAL(18,2) NULL,
        monthly_limit DECIMAL(18,2) NULL,
        effective_from TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        effective_until TIMESTAMP NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        approved_by CHAR(36) NOT NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m07_auth_code (company_id, authority_code),
        INDEX idx_m07_auth_user (company_id, user_id, status),
        INDEX idx_m07_auth_cat (company_id, transaction_category, transaction_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_workflow_definitions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        workflow_code VARCHAR(50) NOT NULL,
        name VARCHAR(160) NOT NULL,
        module_code VARCHAR(20) NOT NULL,
        transaction_type VARCHAR(80) NOT NULL,
        version_no INT NOT NULL DEFAULT 1,
        routing_mode VARCHAR(30) NOT NULL DEFAULT 'SEQUENTIAL',
        min_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        max_amount DECIMAL(18,2) NULL,
        min_quantity DECIMAL(18,3) NULL,
        mill_id CHAR(36) NULL,
        department_name VARCHAR(120) NULL,
        timeout_hours INT NOT NULL DEFAULT 24,
        escalation_role VARCHAR(100) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m07_wf_ver (company_id, workflow_code, version_no),
        INDEX idx_m07_wf_mod (company_id, module_code, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_workflow_steps (
        id CHAR(36) NOT NULL PRIMARY KEY,
        workflow_id CHAR(36) NOT NULL,
        step_order INT NOT NULL,
        stage_name VARCHAR(120) NOT NULL,
        approver_type VARCHAR(40) NOT NULL DEFAULT 'ROLE',
        approver_ref VARCHAR(120) NOT NULL,
        min_approvers INT NOT NULL DEFAULT 1,
        required_documents_json JSON NULL,
        timeout_hours INT NOT NULL DEFAULT 24,
        can_delegate TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m07_step_wf (workflow_id, step_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_approval_requests (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        request_no VARCHAR(50) NOT NULL,
        workflow_id CHAR(36) NULL,
        workflow_version_no INT NOT NULL DEFAULT 1,
        workflow_snapshot_json JSON NULL,
        module_code VARCHAR(20) NOT NULL,
        transaction_type VARCHAR(80) NOT NULL,
        entity_type VARCHAR(80) NOT NULL,
        entity_id VARCHAR(80) NOT NULL,
        commitment_ref VARCHAR(80) NULL,
        idempotency_key VARCHAR(120) NULL,
        mill_id CHAR(36) NULL,
        department_name VARCHAR(120) NULL,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        quantity DECIMAL(18,3) NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'LKR',
        current_stage INT NOT NULL DEFAULT 1,
        total_stages INT NOT NULL DEFAULT 1,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        submitted_by_user_id CHAR(36) NOT NULL,
        submitted_by_employee_id CHAR(36) NULL,
        submission_reason TEXT NOT NULL,
        is_emergency TINYINT(1) NOT NULL DEFAULT 0,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP NULL,
        posted_by CHAR(36) NULL,
        posted_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m07_req_no (company_id, request_no),
        UNIQUE KEY uq_m07_req_idem (company_id, idempotency_key),
        INDEX idx_m07_req_status (company_id, status, module_code),
        INDEX idx_m07_req_commit (company_id, commitment_ref)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_approval_decisions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        request_id CHAR(36) NOT NULL,
        stage_no INT NOT NULL DEFAULT 1,
        action VARCHAR(40) NOT NULL,
        approver_user_id CHAR(36) NOT NULL,
        approver_employee_id CHAR(36) NULL,
        authority_profile_id CHAR(36) NULL,
        delegation_id CHAR(36) NULL,
        limit_checked_amount DECIMAL(18,2) NULL,
        previous_status VARCHAR(30) NOT NULL,
        new_status VARCHAR(30) NOT NULL,
        comment TEXT NOT NULL,
        decided_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m07_dec_req (request_id, decided_at),
        INDEX idx_m07_dec_approver (company_id, approver_user_id, decided_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_authority_delegations (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        delegator_user_id CHAR(36) NOT NULL,
        delegator_employee_id CHAR(36) NULL,
        delegate_user_id CHAR(36) NOT NULL,
        delegate_employee_id CHAR(36) NULL,
        authority_profile_id CHAR(36) NOT NULL,
        transaction_category VARCHAR(60) NOT NULL,
        mill_id CHAR(36) NULL,
        branch_id CHAR(36) NULL,
        allow_onward_delegation TINYINT(1) NOT NULL DEFAULT 0,
        start_at TIMESTAMP NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        reason TEXT NOT NULL,
        approved_by CHAR(36) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m07_del_delegate (company_id, delegate_user_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_emergency_approvals (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        request_id CHAR(36) NULL,
        emergency_category VARCHAR(60) NOT NULL,
        transaction_ref VARCHAR(80) NOT NULL,
        emergency_reason TEXT NOT NULL,
        evidence_note TEXT NULL,
        authorized_by CHAR(36) NOT NULL,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        post_review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
        reviewed_by CHAR(36) NULL,
        reviewed_at TIMESTAMP NULL,
        review_notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m07_emg_company (company_id, post_review_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m07_approval_audit_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        actor_user_id CHAR(36) NOT NULL,
        action VARCHAR(80) NOT NULL,
        target_type VARCHAR(60) NOT NULL,
        target_id VARCHAR(80) NOT NULL,
        previous_state_json JSON NULL,
        new_state_json JSON NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m07_aud_company (company_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m07_approval_audit_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_emergency_approvals`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_authority_delegations`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_approval_decisions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_approval_requests`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_workflow_steps`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_workflow_definitions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m07_authority_profiles`);
  }
}
