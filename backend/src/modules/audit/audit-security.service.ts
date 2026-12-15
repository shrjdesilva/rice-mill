import { createHash } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  M08DataExportLogEntity,
  M08DeviceSecurityLogEntity,
  M08RetentionPolicyEntity,
  M08SecurityAlertRuleEntity,
  M08SecurityEventEntity,
  M08SecurityIncidentEntity,
} from './entities/audit-security.entity.js';
import {
  CreateM08IncidentDto,
  ExportM08EvidenceDto,
  RecordM08DeviceEventDto,
  RecordM08SecurityEventDto,
  UpdateM08IncidentStatusDto,
  UpsertM08RetentionPolicyDto,
} from './dto/audit-security.dto.js';

const DEFAULT_ALERT_RULES = [
  {
    rule_code: 'SEC-RULE-BRUTE-FORCE',
    name: 'Repeated Failed Logins (Brute-Force Detection)',
    category: 'AUTHENTICATION',
    severity: 'HIGH',
    threshold_count: 5,
    window_minutes: 15,
    description: 'Triggers when a user or IP records 5+ failed login attempts within 15 minutes.',
  },
  {
    rule_code: 'SEC-RULE-ACCESS-DENIED',
    name: 'Repeated Unauthorized Access Violations',
    category: 'USER_PERMISSION',
    severity: 'HIGH',
    threshold_count: 3,
    window_minutes: 10,
    description: 'Triggers when an account repeatedly hits blocked endpoints or cross-mill IDOR attempts.',
  },
  {
    rule_code: 'SEC-RULE-SELF-APPROVAL',
    name: 'Self-Approval or Authority Bypass Attempt',
    category: 'APPROVAL',
    severity: 'CRITICAL',
    threshold_count: 1,
    window_minutes: 60,
    description: 'Immediately flags any blocked self-approval or transaction-splitting attempt.',
  },
  {
    rule_code: 'SEC-RULE-FIN-REVERSAL',
    name: 'High-Value Financial Journal or Receipt Reversal',
    category: 'FINANCIAL',
    severity: 'HIGH',
    threshold_count: 1,
    window_minutes: 60,
    description: 'Monitors posted financial journal reversals and customer credit note overrides.',
  },
  {
    rule_code: 'SEC-RULE-WEIGHBRIDGE-TAMPER',
    name: 'Weighbridge Raw Reading Mismatch / Disconnect',
    category: 'DEVICE_INTEGRATION',
    severity: 'CRITICAL',
    threshold_count: 1,
    window_minutes: 30,
    description: 'Flags XK315A serial disconnects or weight discrepancies during procurement.',
  },
  {
    rule_code: 'SEC-RULE-STOCK-WRITEOFF',
    name: 'Unusual Stock Adjustment or Write-Off',
    category: 'PROCUREMENT_INVENTORY',
    severity: 'HIGH',
    threshold_count: 2,
    window_minutes: 60,
    description: 'Monitors repeated paddy or finished rice write-offs and quarantine overrides.',
  },
];

const DEFAULT_RETENTION_POLICIES = [
  { policy_code: 'RET-FINANCIAL', log_category: 'FINANCIAL', retention_days: 2555 },
  { policy_code: 'RET-SECURITY-AUTH', log_category: 'AUTHENTICATION', retention_days: 1095 },
  { policy_code: 'RET-OPERATIONS-INV', log_category: 'PROCUREMENT_INVENTORY', retention_days: 1825 },
  { policy_code: 'RET-WEIGHBRIDGE-HW', log_category: 'DEVICE_INTEGRATION', retention_days: 1825 },
];

@Injectable()
export class AuditSecurityService {
  constructor(
    @InjectRepository(M08SecurityEventEntity)
    private readonly eventRepo: Repository<M08SecurityEventEntity>,
    @InjectRepository(M08SecurityAlertRuleEntity)
    private readonly ruleRepo: Repository<M08SecurityAlertRuleEntity>,
    @InjectRepository(M08SecurityIncidentEntity)
    private readonly incidentRepo: Repository<M08SecurityIncidentEntity>,
    @InjectRepository(M08DeviceSecurityLogEntity)
    private readonly deviceRepo: Repository<M08DeviceSecurityLogEntity>,
    @InjectRepository(M08DataExportLogEntity)
    private readonly exportRepo: Repository<M08DataExportLogEntity>,
    @InjectRepository(M08RetentionPolicyEntity)
    private readonly retentionRepo: Repository<M08RetentionPolicyEntity>,
  ) {}

  computeEventHash(input: {
    prev_hash: string;
    company_id: string;
    category: string;
    outcome: string;
    actor_user_id: string | null;
    entity_id: string;
    summary: string;
  }): string {
    const payload = [
      input.prev_hash,
      input.company_id,
      input.category,
      input.outcome,
      input.actor_user_id ?? 'SYSTEM',
      input.entity_id,
      input.summary,
    ].join('|');
    return createHash('sha256').update(payload).digest('hex');
  }

  async recordSecurityEvent(
    companyId: string,
    actorUserId: string | null,
    dto: RecordM08SecurityEventDto,
  ): Promise<M08SecurityEventEntity> {
    const latest = await this.eventRepo.find({
      where: { company_id: companyId },
      order: { created_at: 'DESC' },
      take: 1,
    });
    const prevHash = latest.length > 0 ? latest[0].hash_chain : 'GENESIS';
    const outcome = dto.outcome ?? 'SUCCESS';
    const hashChain = this.computeEventHash({
      prev_hash: prevHash,
      company_id: companyId,
      category: dto.category,
      outcome,
      actor_user_id: actorUserId,
      entity_id: dto.entity_id,
      summary: dto.summary,
    });

    const event = this.eventRepo.create({
      company_id: companyId,
      event_code: `EVT-${Date.now().toString(36).toUpperCase()}`,
      category: dto.category,
      severity: dto.severity ?? (dto.is_suspicious ? 'HIGH' : 'LOW'),
      outcome,
      source_channel: dto.source_channel ?? 'WEB',
      actor_user_id: actorUserId,
      module_code: dto.module_code ?? 'M08',
      entity_type: dto.entity_type,
      entity_id: dto.entity_id,
      previous_values_json: dto.previous_values_json ?? null,
      new_values_json: dto.new_values_json ?? null,
      approval_ref: dto.approval_ref ?? null,
      source_ip: dto.source_ip ?? null,
      is_suspicious: dto.is_suspicious ?? ['BLOCKED', 'REJECTED'].includes(outcome),
      prev_hash: prevHash,
      hash_chain: hashChain,
      summary: dto.summary,
    });

    return this.eventRepo.save(event);
  }

  async verifyHashChainIntegrity(companyId: string) {
    const events = await this.eventRepo.find({
      where: { company_id: companyId },
      order: { created_at: 'ASC' },
    });

    let expectedPrev = 'GENESIS';
    const tamperedIds: string[] = [];

    for (const evt of events) {
      const recomputed = this.computeEventHash({
        prev_hash: evt.prev_hash,
        company_id: evt.company_id,
        category: evt.category,
        outcome: evt.outcome,
        actor_user_id: evt.actor_user_id,
        entity_id: evt.entity_id,
        summary: evt.summary,
      });

      if (evt.prev_hash !== expectedPrev || evt.hash_chain !== recomputed) {
        tamperedIds.push(evt.id);
      }
      expectedPrev = evt.hash_chain;
    }

    return {
      total_events_checked: events.length,
      valid: tamperedIds.length === 0,
      tampered_event_ids: tamperedIds,
      verified_at: new Date().toISOString(),
    };
  }

  async seedDefaults(companyId: string, actorUserId: string) {
    let rulesCreated = 0;
    for (const r of DEFAULT_ALERT_RULES) {
      const exists = await this.ruleRepo.findOne({
        where: { company_id: companyId, rule_code: r.rule_code },
      });
      if (exists) continue;
      await this.ruleRepo.save(
        this.ruleRepo.create({
          company_id: companyId,
          ...r,
          is_active: true,
          created_by: actorUserId,
        }),
      );
      rulesCreated++;
    }

    let policiesCreated = 0;
    for (const p of DEFAULT_RETENTION_POLICIES) {
      const exists = await this.retentionRepo.findOne({
        where: { company_id: companyId, policy_code: p.policy_code },
      });
      if (exists) continue;
      await this.retentionRepo.save(
        this.retentionRepo.create({
          company_id: companyId,
          ...p,
          archive_enabled: true,
          immutable_lock: true,
          updated_by: actorUserId,
        }),
      );
      policiesCreated++;
    }

    return { rules_created: rulesCreated, policies_created: policiesCreated };
  }

  async createIncident(companyId: string, actorUserId: string, dto: CreateM08IncidentDto) {
    const incident = this.incidentRepo.create({
      company_id: companyId,
      incident_no: `INC-${Date.now().toString(36).toUpperCase()}`,
      title: dto.title,
      category: dto.category,
      severity: dto.severity ?? 'HIGH',
      status: 'OPEN',
      assigned_to_user_id: dto.assigned_to_user_id ?? null,
      related_event_id: dto.related_event_id ?? null,
      summary: dto.summary,
      reported_by: actorUserId,
    });
    const saved = await this.incidentRepo.save(incident);

    await this.recordSecurityEvent(companyId, actorUserId, {
      category: 'CONFIG',
      severity: saved.severity,
      outcome: 'SUCCESS',
      module_code: 'M08',
      entity_type: 'm08_security_incidents',
      entity_id: saved.id,
      summary: `Security incident ${saved.incident_no} opened: ${saved.title}`,
    });

    return saved;
  }

  async updateIncidentStatus(
    companyId: string,
    incidentId: string,
    actorUserId: string,
    dto: UpdateM08IncidentStatusDto,
  ) {
    const incident = await this.incidentRepo.findOne({
      where: { id: incidentId, company_id: companyId },
    });
    if (!incident) throw new NotFoundException('Security incident not found');

    if (['RESOLVED', 'CLOSED'].includes(dto.status) && !dto.resolution_notes?.trim()) {
      throw new BadRequestException('Resolution notes are mandatory when resolving or closing an incident');
    }

    const prevStatus = incident.status;
    incident.status = dto.status;
    if (dto.investigation_notes !== undefined) {
      incident.investigation_notes = dto.investigation_notes;
    }
    if (dto.resolution_notes !== undefined) {
      incident.resolution_notes = dto.resolution_notes;
    }
    if (['RESOLVED', 'CLOSED'].includes(dto.status)) {
      incident.resolved_by = actorUserId;
      incident.resolved_at = new Date();
    }

    const saved = await this.incidentRepo.save(incident);
    await this.recordSecurityEvent(companyId, actorUserId, {
      category: 'CONFIG',
      severity: saved.severity,
      outcome: 'SUCCESS',
      module_code: 'M08',
      entity_type: 'm08_security_incidents',
      entity_id: saved.id,
      previous_values_json: { status: prevStatus },
      new_values_json: { status: saved.status },
      summary: `Security incident ${saved.incident_no} transitioned ${prevStatus} -> ${saved.status}`,
    });
    return saved;
  }

  async recordDeviceEvent(companyId: string, actorUserId: string, dto: RecordM08DeviceEventDto) {
    const log = await this.deviceRepo.save(
      this.deviceRepo.create({
        company_id: companyId,
        device_type: dto.device_type,
        device_identifier: dto.device_identifier,
        mill_id: dto.mill_id ?? null,
        event_type: dto.event_type,
        severity: dto.severity ?? (dto.event_type === 'TAMPER_ALERT' ? 'CRITICAL' : 'MEDIUM'),
        payload_summary: dto.payload_summary,
      }),
    );

    if (['TAMPER_ALERT', 'RAW_READING_MISMATCH', 'AUTH_FAILURE'].includes(dto.event_type)) {
      await this.recordSecurityEvent(companyId, actorUserId, {
        category: 'DEVICE_INTEGRATION',
        severity: log.severity,
        outcome: 'BLOCKED',
        source_channel: dto.device_type === 'MOBILE_POS' ? 'MOBILE' : 'WINDOWS_CONNECTOR',
        module_code: 'M14',
        entity_type: 'm08_device_security_logs',
        entity_id: log.id,
        is_suspicious: true,
        summary: `${dto.device_type} (${dto.device_identifier}) ${dto.event_type}: ${dto.payload_summary}`,
      });
    }

    return log;
  }

  async exportEvidence(companyId: string, actorUserId: string, dto: ExportM08EvidenceDto) {
    const where: any = { company_id: companyId };
    if (dto.category_filter) {
      where.category = dto.category_filter;
    }
    const events = await this.eventRepo.find({
      where,
      order: { created_at: 'DESC' },
      take: 500,
    });

    const serialized = JSON.stringify(events);
    const checksum = createHash('sha256').update(serialized).digest('hex');

    const exportLog = await this.exportRepo.save(
      this.exportRepo.create({
        company_id: companyId,
        exported_by_user_id: actorUserId,
        export_type: dto.export_type,
        format: dto.format ?? 'JSON',
        record_count: events.length,
        filter_summary: dto.category_filter ? `category=${dto.category_filter}` : 'ALL',
        reason: dto.reason,
        checksum_sha256: checksum,
      }),
    );

    return {
      export_log: exportLog,
      checksum_sha256: checksum,
      records: events,
    };
  }

  async upsertRetentionPolicy(
    companyId: string,
    actorUserId: string,
    dto: UpsertM08RetentionPolicyDto,
  ) {
    let policy = await this.retentionRepo.findOne({
      where: { company_id: companyId, policy_code: dto.policy_code },
    });
    if (policy) {
      policy.log_category = dto.log_category;
      policy.retention_days = dto.retention_days;
      policy.archive_enabled = dto.archive_enabled ?? policy.archive_enabled;
      policy.immutable_lock = dto.immutable_lock ?? policy.immutable_lock;
      policy.updated_by = actorUserId;
      policy.updated_at = new Date();
    } else {
      policy = this.retentionRepo.create({
        company_id: companyId,
        policy_code: dto.policy_code,
        log_category: dto.log_category,
        retention_days: dto.retention_days,
        archive_enabled: dto.archive_enabled ?? true,
        immutable_lock: dto.immutable_lock ?? true,
        updated_by: actorUserId,
      });
    }
    return this.retentionRepo.save(policy);
  }

  async getDashboard(companyId: string) {
    const [events, rules, incidents, deviceLogs, exportLogs, retentionPolicies, integrity] =
      await Promise.all([
        this.eventRepo.find({
          where: { company_id: companyId },
          order: { created_at: 'DESC' },
          take: 100,
        }),
        this.ruleRepo.find({
          where: { company_id: companyId },
          order: { rule_code: 'ASC' },
        }),
        this.incidentRepo.find({
          where: { company_id: companyId },
          order: { created_at: 'DESC' },
          take: 50,
        }),
        this.deviceRepo.find({
          where: { company_id: companyId },
          order: { recorded_at: 'DESC' },
          take: 50,
        }),
        this.exportRepo.find({
          where: { company_id: companyId },
          order: { exported_at: 'DESC' },
          take: 50,
        }),
        this.retentionRepo.find({
          where: { company_id: companyId },
          order: { policy_code: 'ASC' },
        }),
        this.verifyHashChainIntegrity(companyId),
      ]);

    return {
      summary: {
        total_security_events: events.length,
        suspicious_events: events.filter((e) => e.is_suspicious).length,
        blocked_or_failed: events.filter((e) => ['BLOCKED', 'FAILED', 'REJECTED'].includes(e.outcome)).length,
        open_incidents: incidents.filter((i) => ['OPEN', 'INVESTIGATING'].includes(i.status)).length,
        active_alert_rules: rules.filter((r) => r.is_active).length,
        device_alerts: deviceLogs.filter((d) => ['HIGH', 'CRITICAL'].includes(d.severity)).length,
        evidence_exports: exportLogs.length,
        chain_integrity_valid: integrity.valid,
      },
      integrity,
      events,
      rules,
      incidents,
      device_logs: deviceLogs,
      export_logs: exportLogs,
      retention_policies: retentionPolicies,
    };
  }
}
