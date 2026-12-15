import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  M10DashboardLayoutEntity,
  M10NotificationEntity,
  M10NotificationRuleEntity,
  M10ScheduledReportEntity,
  M10UserNotificationPrefEntity,
} from './entities/m10-intelligence.entity.js';
import {
  DispatchM10NotificationDto,
  SaveM10DashboardLayoutDto,
  UpdateM10NotificationPrefsDto,
} from './dto/m10-intelligence.dto.js';

const DEFAULT_NOTIFICATION_RULES = [
  {
    rule_code: 'NTF-LOW-PADDY',
    name: 'Low Company-Owned Paddy Stock',
    trigger_module: 'M18',
    trigger_event: 'PADDY_BELOW_REORDER',
    category: 'INVENTORY',
    priority: 'HIGH',
    channel: 'IN_APP',
    recipient_role: 'Mill Manager',
    threshold_value: 'Configured per mill in M09',
    escalation_minutes: 120,
    escalation_role: 'AGM',
    max_escalations: 3,
  },
  {
    rule_code: 'NTF-FARMER-PAY',
    name: 'Farmer Payment Awaiting Approval',
    trigger_module: 'M16',
    trigger_event: 'FARMER_PAYMENT_SUBMITTED',
    category: 'FARMER_PAYMENTS',
    priority: 'HIGH',
    channel: 'IN_APP',
    recipient_role: 'Finance Manager',
    threshold_value: 'M07 authority threshold',
    escalation_minutes: 60,
    escalation_role: 'AGM',
    max_escalations: 3,
  },
  {
    rule_code: 'NTF-PROD-VARIANCE',
    name: 'Unexplained Production Variance Alert',
    trigger_module: 'M20',
    trigger_event: 'PRODUCTION_VARIANCE_EXCEEDED',
    category: 'PRODUCTION',
    priority: 'HIGH',
    channel: 'IN_APP',
    recipient_role: 'Mill Manager',
    threshold_value: 'M09 variance_review_threshold_pct',
    escalation_minutes: 60,
    escalation_role: 'AGM',
    max_escalations: 2,
  },
  {
    rule_code: 'NTF-CREDIT-LIMIT',
    name: 'Shop Credit Limit Warning',
    trigger_module: 'M35',
    trigger_event: 'CREDIT_UTILIZATION_WARNING',
    category: 'CREDIT',
    priority: 'HIGH',
    channel: 'IN_APP',
    recipient_role: 'Sales Manager',
    threshold_value: '85% utilization',
    escalation_minutes: 120,
    escalation_role: 'AGM',
    max_escalations: 2,
  },
  {
    rule_code: 'NTF-CREDIT-EXPIRY',
    name: 'Shop Credit Agreement Expired',
    trigger_module: 'M35',
    trigger_event: 'CREDIT_EXPIRED',
    category: 'CREDIT',
    priority: 'HIGH',
    channel: 'IN_APP',
    recipient_role: 'Sales Executive',
    threshold_value: 'Expiry date passed',
    escalation_minutes: 180,
    escalation_role: 'Sales Manager',
    max_escalations: 2,
  },
  {
    rule_code: 'NTF-WB-DISCONNECT',
    name: 'XK315A Weighbridge Disconnected',
    trigger_module: 'M14',
    trigger_event: 'WEIGHBRIDGE_OFFLINE',
    category: 'SYSTEM_HEALTH',
    priority: 'CRITICAL',
    channel: 'IN_APP',
    recipient_role: 'Mill Manager',
    threshold_value: 'Heartbeat timeout',
    escalation_minutes: 15,
    escalation_role: 'System Administrator',
    max_escalations: 3,
  },
  {
    rule_code: 'NTF-SEC-CRITICAL',
    name: 'Critical M08 Security Incident',
    trigger_module: 'M08',
    trigger_event: 'SECURITY_INCIDENT_CRITICAL',
    category: 'SECURITY',
    priority: 'CRITICAL',
    channel: 'IN_APP',
    recipient_role: 'Internal Auditor',
    threshold_value: 'Immediate',
    escalation_minutes: 15,
    escalation_role: 'AGM',
    max_escalations: 5,
  },
];

const DEFAULT_SCHEDULED_REPORTS = [
  {
    schedule_code: 'RPT-DAILY-MGMT',
    name: 'Daily Rice Mill Operations & Cash Summary',
    frequency: 'DAILY',
    timezone: 'Asia/Colombo',
    report_scope: 'COMPANY_WIDE',
    recipient_roles_json: ['AGM', 'Mill Manager', 'Finance Manager'],
  },
  {
    schedule_code: 'RPT-WEEKLY-PERF',
    name: 'Weekly Procurement, Yield & Credit Ageing Digest',
    frequency: 'WEEKLY',
    timezone: 'Asia/Colombo',
    report_scope: 'COMPANY_WIDE',
    recipient_roles_json: ['AGM', 'Sales Manager', 'Accountant'],
  },
  {
    schedule_code: 'RPT-MONTHLY-FIN',
    name: 'Monthly Reconciled Profitability & Inventory Valuation (M36)',
    frequency: 'MONTHLY',
    timezone: 'Asia/Colombo',
    report_scope: 'COMPANY_WIDE',
    recipient_roles_json: ['AGM', 'Finance Manager', 'Internal Auditor'],
  },
];

export const ROLE_DASHBOARD_TEMPLATES = [
  { key: 'AGM_OVERALL', name: 'AGM Overall Management', route: '/dashboard', module: 'M10' },
  { key: 'MILL_OPERATIONS', name: 'Mill Operations & Comparison', route: '/mills', module: 'M02' },
  { key: 'PROCUREMENT', name: 'Paddy Procurement & Farmers', route: '/procurement?tab=purchases', module: 'M13' },
  { key: 'WEIGHBRIDGE', name: 'Weighbridge & XK315A Monitor', route: '/procurement?tab=weighbridge', module: 'M14' },
  { key: 'PRODUCTION', name: 'Milling Production & Yield', route: '/production-batches', module: 'M20' },
  { key: 'WAREHOUSE_INVENTORY', name: 'Warehouse & Stock Ownership', route: '/paddy-inventory', module: 'M18' },
  { key: 'PACKAGING', name: 'Packaging (5 kg & 25 kg Bags)', route: '/finished-goods-quality', module: 'M24' },
  { key: 'SALES_CREDIT', name: 'Sales, Shops & Credit Control', route: '/sales-credit', module: 'M35' },
  { key: 'FINANCE_M36', name: 'Finance & Accounting (M36)', route: '/finance-bi', module: 'M36' },
  { key: 'SECURITY_AUDIT', name: 'Security, Audit & System Health', route: '/audit?tab=logs', module: 'M08' },
];

@Injectable()
export class M10IntelligenceService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(M10NotificationEntity)
    private readonly notifRepo: Repository<M10NotificationEntity>,
    @InjectRepository(M10NotificationRuleEntity)
    private readonly ruleRepo: Repository<M10NotificationRuleEntity>,
    @InjectRepository(M10UserNotificationPrefEntity)
    private readonly prefRepo: Repository<M10UserNotificationPrefEntity>,
    @InjectRepository(M10DashboardLayoutEntity)
    private readonly layoutRepo: Repository<M10DashboardLayoutEntity>,
    @InjectRepository(M10ScheduledReportEntity)
    private readonly schedRepo: Repository<M10ScheduledReportEntity>,
  ) {}

  async seedDefaults(companyId: string, actorUserId: string) {
    let rulesCreated = 0;
    for (const r of DEFAULT_NOTIFICATION_RULES) {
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

    let schedulesCreated = 0;
    for (const s of DEFAULT_SCHEDULED_REPORTS) {
      const exists = await this.schedRepo.findOne({
        where: { company_id: companyId, schedule_code: s.schedule_code },
      });
      if (exists) continue;
      await this.schedRepo.save(
        this.schedRepo.create({
          company_id: companyId,
          ...s,
          status: 'ACTIVE',
          created_by: actorUserId,
        }),
      );
      schedulesCreated++;
    }

    return { rules_created: rulesCreated, schedules_created: schedulesCreated };
  }

  async getMillComparison(companyId: string) {
    const rows = await this.dataSource.query(
      `SELECT
         m.id AS mill_id,
         m.name AS mill_name,
         m.status AS mill_status,
         COALESCE(SUM(CASE WHEN pl.ownership_type = 'COMPANY_OWNED' THEN pl.current_weight_kg ELSE 0 END), 0) AS company_paddy_kg,
         COALESCE(SUM(CASE WHEN pl.ownership_type = 'CUSTOMER_OWNED' THEN pl.current_weight_kg ELSE 0 END), 0) AS customer_paddy_kg,
         COUNT(DISTINCT pl.id) AS paddy_lots_count
       FROM mills m
       LEFT JOIN paddy_lots pl
         ON pl.mill_id = m.id
        AND pl.company_id = m.company_id
        AND pl.deleted_at IS NULL
       WHERE m.company_id = ?
         AND m.deleted_at IS NULL
       GROUP BY m.id, m.name, m.status
       ORDER BY m.name ASC`,
      [companyId],
    );
    return rows;
  }

  async getSystemHealth(companyId: string) {
    const started = Date.now();
    let dbConnected = false;
    try {
      await this.dataSource.query('SELECT 1 AS ok');
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
    const dbLatencyMs = Date.now() - started;

    const [openIncidentsRow] = await this.dataSource
      .query(
        `SELECT COUNT(*) AS cnt FROM m08_security_incidents WHERE company_id = ? AND status IN ('OPEN','INVESTIGATING')`,
        [companyId],
      )
      .catch(() => [{ cnt: 0 }]);

    const [pendingApprovalsRow] = await this.dataSource
      .query(
        `SELECT COUNT(*) AS cnt FROM m07_approval_requests WHERE company_id = ? AND status IN ('PENDING','PARTIALLY_APPROVED')`,
        [companyId],
      )
      .catch(() => [{ cnt: 0 }]);

    const mem = process.memoryUsage();
    return {
      status: dbConnected ? 'HEALTHY' : 'DEGRADED',
      database_connected: dbConnected,
      database_latency_ms: dbLatencyMs,
      uptime_seconds: Math.floor(process.uptime()),
      heap_used_mb: Number((mem.heapUsed / 1024 / 1024).toFixed(1)),
      open_security_incidents: Number(openIncidentsRow?.cnt ?? 0),
      pending_m07_approvals: Number(pendingApprovalsRow?.cnt ?? 0),
      checked_at: new Date().toISOString(),
    };
  }

  async getHubOverview(companyId: string, userId: string) {
    const [notifications, rules, schedules, layouts, prefs, millComparison, health] =
      await Promise.all([
        this.notifRepo.find({
          where: { company_id: companyId, recipient_user_id: userId },
          order: { created_at: 'DESC' },
          take: 50,
        }),
        this.ruleRepo.find({ where: { company_id: companyId }, order: { rule_code: 'ASC' } }),
        this.schedRepo.find({ where: { company_id: companyId }, order: { schedule_code: 'ASC' } }),
        this.layoutRepo.find({ where: { company_id: companyId, user_id: userId } }),
        this.prefRepo.findOne({ where: { company_id: companyId, user_id: userId } }),
        this.getMillComparison(companyId).catch(() => []),
        this.getSystemHealth(companyId),
      ]);

    return {
      refreshed_at: new Date().toISOString(),
      summary: {
        unread_notifications: notifications.filter((n) => !n.is_read).length,
        critical_unread: notifications.filter((n) => !n.is_read && n.priority === 'CRITICAL').length,
        active_rules: rules.filter((r) => r.is_active).length,
        active_schedules: schedules.filter((s) => s.status === 'ACTIVE').length,
        mills_monitored: millComparison.length,
        system_status: health.status,
      },
      templates: ROLE_DASHBOARD_TEMPLATES,
      notifications,
      rules,
      schedules,
      layouts,
      preferences: prefs,
      mill_comparison: millComparison,
      health,
    };
  }

  async dispatchNotification(
    companyId: string,
    actorUserId: string,
    dto: DispatchM10NotificationDto,
  ) {
    if (dto.idempotency_key) {
      const existing = await this.notifRepo.findOne({
        where: { company_id: companyId, idempotency_key: dto.idempotency_key },
      });
      if (existing) {
        throw new ConflictException(
          `Duplicate notification prevented by idempotency key (${existing.notification_no})`,
        );
      }
    }

    const recipientId = dto.recipient_user_id ?? actorUserId;
    const priority = dto.priority ?? 'NORMAL';
    const isMandatory = priority === 'CRITICAL' || dto.category === 'SECURITY';

    // Check personal quiet hours / channel preferences for non-critical notifications
    let deliveryStatus = 'SENT';
    if (!isMandatory) {
      const pref = await this.prefRepo.findOne({
        where: { company_id: companyId, user_id: recipientId },
      });
      if (pref && dto.channel === 'EMAIL' && !pref.email_enabled) {
        deliveryStatus = 'QUEUED';
      }
    }

    const notif = this.notifRepo.create({
      company_id: companyId,
      notification_no: `NTF-${Date.now().toString(36).toUpperCase()}`,
      idempotency_key: dto.idempotency_key ?? null,
      recipient_user_id: recipientId,
      category: dto.category,
      priority,
      channel: dto.channel ?? 'IN_APP',
      title: dto.title,
      message: dto.message,
      source_module: dto.source_module ?? 'M10',
      action_link: dto.action_link ?? null,
      delivery_status: deliveryStatus,
      retry_count: 0,
      is_read: false,
      is_acknowledged: false,
      escalation_level: 0,
    });

    return this.notifRepo.save(notif);
  }

  async markRead(companyId: string, userId: string, id: string) {
    const n = await this.notifRepo.findOne({
      where: { id, company_id: companyId, recipient_user_id: userId },
    });
    if (!n) throw new NotFoundException('Notification not found');
    n.is_read = true;
    n.read_at = new Date();
    return this.notifRepo.save(n);
  }

  async acknowledge(companyId: string, userId: string, id: string) {
    const n = await this.notifRepo.findOne({
      where: { id, company_id: companyId, recipient_user_id: userId },
    });
    if (!n) throw new NotFoundException('Notification not found');
    n.is_read = true;
    n.read_at = n.read_at ?? new Date();
    n.is_acknowledged = true;
    n.acknowledged_at = new Date();
    return this.notifRepo.save(n);
  }

  async markAllRead(companyId: string, userId: string) {
    const unread = await this.notifRepo.find({
      where: { company_id: companyId, recipient_user_id: userId, is_read: false },
    });
    const now = new Date();
    for (const n of unread) {
      n.is_read = true;
      n.read_at = now;
      await this.notifRepo.save(n);
    }
    return { marked_read: unread.length };
  }

  async escalateNotification(companyId: string, id: string, maxEscalations = 3) {
    const n = await this.notifRepo.findOne({ where: { id, company_id: companyId } });
    if (!n) throw new NotFoundException('Notification not found');
    if (n.escalation_level >= maxEscalations) {
      throw new BadRequestException(
        `Maximum escalation level (${maxEscalations}) reached; preventing duplicate spam`,
      );
    }
    n.escalation_level += 1;
    n.priority = 'CRITICAL';
    return this.notifRepo.save(n);
  }

  async toggleSchedule(companyId: string, id: string) {
    const s = await this.schedRepo.findOne({ where: { id, company_id: companyId } });
    if (!s) throw new NotFoundException('Scheduled report not found');
    s.status = s.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    return this.schedRepo.save(s);
  }

  async saveLayout(companyId: string, userId: string, dto: SaveM10DashboardLayoutDto) {
    let layout = await this.layoutRepo.findOne({
      where: { company_id: companyId, user_id: userId, dashboard_key: dto.dashboard_key },
    });
    if (layout) {
      layout.name = dto.name;
      layout.widgets_json = dto.widgets_json;
      layout.default_mill_id = dto.default_mill_id ?? null;
      layout.refresh_seconds = dto.refresh_seconds ?? layout.refresh_seconds;
      layout.is_default = dto.is_default ?? layout.is_default;
      layout.updated_at = new Date();
    } else {
      layout = this.layoutRepo.create({
        company_id: companyId,
        user_id: userId,
        dashboard_key: dto.dashboard_key,
        name: dto.name,
        widgets_json: dto.widgets_json,
        default_mill_id: dto.default_mill_id ?? null,
        refresh_seconds: dto.refresh_seconds ?? 60,
        is_default: dto.is_default ?? false,
      });
    }
    return this.layoutRepo.save(layout);
  }

  async updatePreferences(
    companyId: string,
    userId: string,
    dto: UpdateM10NotificationPrefsDto,
  ) {
    let pref = await this.prefRepo.findOne({ where: { company_id: companyId, user_id: userId } });
    if (pref) {
      Object.assign(pref, dto, { updated_at: new Date() });
    } else {
      pref = this.prefRepo.create({
        company_id: companyId,
        user_id: userId,
        ...dto,
      });
    }
    return this.prefRepo.save(pref);
  }
}
