import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  WeighbridgeDeviceEntity,
  WeighbridgeTicketEntity,
} from './entities/procurement.entity.js';
import {
  M14CalibrationRecordEntity,
  M14OfflineSyncEventEntity,
  M14RawDiagnosticEntity,
  M14TicketPrintLogEntity,
  M14WeighingSessionEntity,
  M14WindowsConnectorEntity,
} from './entities/weighbridge-hardware.entity.js';
import {
  BatchOfflineSyncDto,
  CaptureM14WeightDto,
  ConnectorHeartbeatDto,
  CreateM14CalibrationDto,
  CreateM14SessionDto,
  RecordM14RawDiagnosticDto,
  RegisterM14ConnectorDto,
} from './dto/weighbridge-hardware.dto.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class WeighbridgeHardwareService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(WeighbridgeDeviceEntity)
    private readonly deviceRepo: Repository<WeighbridgeDeviceEntity>,
    @InjectRepository(WeighbridgeTicketEntity)
    private readonly ticketRepo: Repository<WeighbridgeTicketEntity>,
    @InjectRepository(M14WindowsConnectorEntity)
    private readonly connRepo: Repository<M14WindowsConnectorEntity>,
    @InjectRepository(M14RawDiagnosticEntity)
    private readonly diagRepo: Repository<M14RawDiagnosticEntity>,
    @InjectRepository(M14WeighingSessionEntity)
    private readonly sessRepo: Repository<M14WeighingSessionEntity>,
    @InjectRepository(M14CalibrationRecordEntity)
    private readonly calRepo: Repository<M14CalibrationRecordEntity>,
    @InjectRepository(M14OfflineSyncEventEntity)
    private readonly syncRepo: Repository<M14OfflineSyncEventEntity>,
    @InjectRepository(M14TicketPrintLogEntity)
    private readonly printRepo: Repository<M14TicketPrintLogEntity>,
    private readonly auditSecurity: AuditSecurityService,
  ) {}

  async registerConnector(
    companyId: string,
    actorUserId: string,
    dto: RegisterM14ConnectorDto,
  ) {
    const code = dto.connector_code.trim().toUpperCase();
    const dup = await this.connRepo.findOne({
      where: { company_id: companyId, connector_code: code },
    });
    if (dup) throw new ConflictException(`Windows connector '${code}' already exists`);

    const rawToken = randomBytes(24).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const saved = await this.connRepo.save(
      this.connRepo.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        connector_code: code,
        host_name: dto.host_name.trim(),
        com_port: dto.com_port.trim().toUpperCase(),
        baud_rate: dto.baud_rate ?? 9600,
        data_bits: dto.data_bits ?? 8,
        parity: dto.parity ?? 'NONE',
        stop_bits: dto.stop_bits ?? 1,
        flow_control: dto.flow_control ?? 'NONE',
        api_token_hash: tokenHash,
        protocol_parser_version: 'UNVERIFIED_DIAGNOSTIC_V1',
        status: 'REGISTERED',
        created_by: actorUserId,
      }),
    );

    await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
      category: 'DEVICE_INTEGRATION',
      severity: 'LOW',
      outcome: 'SUCCESS',
      source_channel: 'WINDOWS_CONNECTOR',
      module_code: 'M14',
      entity_type: 'm14_windows_connectors',
      entity_id: saved.id,
      summary: `Registered Windows RS232 Connector ${saved.connector_code} (${saved.com_port} @ ${saved.baud_rate} baud, protocol unverified)`,
    });

    // Return token once on creation; never exposed again
    const { api_token_hash: _omitted, ...safeConnector } = saved;
    return { connector: safeConnector, issued_connector_token_once: rawToken };
  }

  async heartbeatConnector(
    companyId: string,
    connectorId: string,
    dto: ConnectorHeartbeatDto,
  ) {
    const conn = await this.connRepo.findOne({
      where: { id: connectorId, company_id: companyId },
    });
    if (!conn) throw new NotFoundException('Windows connector not found');
    conn.status = dto.status;
    conn.last_heartbeat_at = new Date();
    conn.last_error = dto.last_error ?? null;
    const saved = await this.connRepo.save(conn);
    const { api_token_hash: _omitted, ...safe } = saved;
    return safe;
  }

  async recordRawDiagnosticSample(
    companyId: string,
    actorUserId: string,
    dto: RecordM14RawDiagnosticDto,
  ) {
    // Always preserve raw bytes and mark parser unverified unless verified on physical device
    const saved = await this.diagRepo.save(
      this.diagRepo.create({
        company_id: companyId,
        device_id: dto.device_id ?? null,
        connector_id: dto.connector_id ?? null,
        sample_label: dto.sample_label,
        raw_text: dto.raw_text ?? null,
        raw_hex: dto.raw_hex.trim(),
        parsed_weight_kg:
          dto.parsed_weight_kg !== undefined ? dto.parsed_weight_kg.toFixed(2) : null,
        unit: 'kg',
        parser_version: 'UNVERIFIED_DIAGNOSTIC_V1',
        is_verified_protocol: false,
        captured_by: actorUserId,
      }),
    );
    return saved;
  }

  async createSession(companyId: string, actorUserId: string, dto: CreateM14SessionDto) {
    if (dto.source_mode === 'MANUAL' && !dto.reason?.trim()) {
      throw new BadRequestException('Mandatory reason is required when creating a MANUAL weighing session');
    }

    if (dto.device_id) {
      const dev = await this.deviceRepo.findOne({
        where: { id: dto.device_id, company_id: companyId },
      });
      if (!dev) throw new NotFoundException('Weighbridge device not found');
      if (dev.status !== 'active') {
        throw new ForbiddenException(`Weighbridge device ${dev.device_code} is ${dev.status}`);
      }
      // Calibration expiry check
      const cal = await this.calRepo.findOne({
        where: { company_id: companyId, device_id: dev.id },
        order: { expiry_date: 'DESC' },
      });
      const today = new Date().toISOString().slice(0, 10);
      if (cal && cal.expiry_date < today) {
        throw new BadRequestException(
          `Calibration certificate ${cal.certificate_no} expired on ${cal.expiry_date}`,
        );
      }
    }

    return this.sessRepo.save(
      this.sessRepo.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        session_number: `WBS-${Date.now().toString(36).toUpperCase()}`,
        device_id: dto.device_id ?? null,
        connector_id: dto.connector_id ?? null,
        operator_user_id: actorUserId,
        vehicle_number: dto.vehicle_number.trim().toUpperCase(),
        driver_name: dto.driver_name?.trim() ?? null,
        transaction_type: dto.transaction_type,
        transaction_ref: dto.transaction_ref?.trim() ?? null,
        source_mode: dto.source_mode,
        stability_source: dto.source_mode === 'MANUAL' ? 'MANUAL' : 'SOFTWARE_POLICY',
        status: 'WAITING_GROSS',
        reason: dto.reason?.trim() ?? null,
      }),
    );
  }

  async captureGross(
    companyId: string,
    sessionId: string,
    actorUserId: string,
    dto: CaptureM14WeightDto,
  ) {
    const sess = await this.sessRepo.findOne({
      where: { id: sessionId, company_id: companyId },
    });
    if (!sess) throw new NotFoundException('Weighing session not found');
    if (!['WAITING_GROSS', 'REWEIGH_REQUIRED'].includes(sess.status)) {
      throw new ForbiddenException(`Cannot capture gross on session in status ${sess.status}`);
    }
    if (sess.source_mode === 'MANUAL' && !dto.reason?.trim() && !sess.reason) {
      throw new BadRequestException('Mandatory reason required for manual weight capture');
    }

    sess.gross_weight_kg = round2(dto.weight_kg).toFixed(2);
    sess.is_stable = dto.is_stable ?? true;
    sess.stability_source = dto.stability_source ?? sess.stability_source;
    sess.raw_reading_ref = dto.raw_reading_ref ?? null;
    sess.status = 'GROSS_CAPTURED';
    const saved = await this.sessRepo.save(sess);

    await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
      category: 'DEVICE_INTEGRATION',
      severity: 'LOW',
      outcome: 'SUCCESS',
      module_code: 'M14',
      entity_type: 'm14_weighing_sessions',
      entity_id: saved.id,
      summary: `Captured gross weight ${saved.gross_weight_kg} kg (${saved.source_mode}) on ${saved.session_number}`,
    });
    return saved;
  }

  async captureTareAndComplete(
    companyId: string,
    sessionId: string,
    actorUserId: string,
    dto: CaptureM14WeightDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const sessRepo = manager.getRepository(M14WeighingSessionEntity);
      const ticketRepo = manager.getRepository(WeighbridgeTicketEntity);

      const sess = await sessRepo.findOne({
        where: { id: sessionId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!sess) throw new NotFoundException('Weighing session not found');
      if (sess.status !== 'GROSS_CAPTURED') {
        throw new ForbiddenException(
          `Completed/unready session (${sess.status}) cannot accept tare capture`,
        );
      }

      const gross = Number(sess.gross_weight_kg || 0);
      if (dto.weight_kg >= gross) {
        throw new BadRequestException('Tare weight must be strictly less than gross weight');
      }

      const net = round2(gross - dto.weight_kg);
      sess.tare_weight_kg = round2(dto.weight_kg).toFixed(2);
      sess.net_weight_kg = net.toFixed(2);
      sess.status = 'COMPLETED';
      sess.completed_at = new Date();
      if (dto.raw_reading_ref) {
        sess.raw_reading_ref = sess.raw_reading_ref
          ? `${sess.raw_reading_ref}\nTARE: ${dto.raw_reading_ref}`
          : dto.raw_reading_ref;
      }

      const count = await ticketRepo.count({ where: { company_id: companyId }, withDeleted: true });
      const ticket = await ticketRepo.save(
        ticketRepo.create({
          company_id: companyId,
          mill_id: sess.mill_id,
          ticket_number: `WB-${String(count + 1).padStart(5, '0')}`,
          device_id: sess.device_id,
          entry_mode: sess.source_mode === 'MANUAL' ? 'MANUAL_AUTHORIZED' : 'ELECTRONIC_SERIAL',
          vehicle_number: sess.vehicle_number,
          driver_name: sess.driver_name,
          gross_weight_kg: gross.toFixed(2),
          tare_weight_kg: sess.tare_weight_kg,
          net_weight_kg: sess.net_weight_kg,
          raw_serial_payload: sess.raw_reading_ref,
          status: 'COMPLETED',
          captured_by: actorUserId,
          notes: `Session ${sess.session_number} (${sess.transaction_type})`,
        }),
      );

      sess.ticket_id = ticket.id;
      const savedSession = await sessRepo.save(sess);

      await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
        category: 'DEVICE_INTEGRATION',
        severity: 'LOW',
        outcome: 'SUCCESS',
        module_code: 'M14',
        entity_type: 'weighbridge_tickets',
        entity_id: ticket.id,
        summary: `Completed weighing ticket ${ticket.ticket_number}: Gross ${gross}, Tare ${sess.tare_weight_kg}, Net ${net} kg`,
      });

      return { session: savedSession, ticket };
    });
  }

  async reweighSession(companyId: string, originalSessionId: string, actorUserId: string, reason: string) {
    if (!reason?.trim()) throw new BadRequestException('Reweigh reason is mandatory');
    const orig = await this.sessRepo.findOne({
      where: { id: originalSessionId, company_id: companyId },
    });
    if (!orig) throw new NotFoundException('Original weighing session not found');

    // Never overwrite the original completed session; create a new linked session
    return this.sessRepo.save(
      this.sessRepo.create({
        company_id: companyId,
        mill_id: orig.mill_id,
        session_number: `WBS-RW-${Date.now().toString(36).toUpperCase()}`,
        device_id: orig.device_id,
        connector_id: orig.connector_id,
        operator_user_id: actorUserId,
        vehicle_number: orig.vehicle_number,
        driver_name: orig.driver_name,
        transaction_type: orig.transaction_type,
        transaction_ref: orig.transaction_ref,
        source_mode: orig.source_mode,
        stability_source: orig.stability_source,
        status: 'WAITING_GROSS',
        reweigh_of_session_id: orig.id,
        reason: reason.trim(),
      }),
    );
  }

  async ingestOfflineSyncBatch(companyId: string, dto: BatchOfflineSyncDto) {
    const conn = await this.connRepo.findOne({
      where: { id: dto.connector_id, company_id: companyId },
    });
    if (!conn) throw new NotFoundException('Registered Windows connector not found');

    let synced = 0;
    let duplicatesSkipped = 0;

    for (const evt of dto.events) {
      const existing = await this.syncRepo.findOne({
        where: { company_id: companyId, event_idempotency_key: evt.event_idempotency_key },
      });
      if (existing) {
        duplicatesSkipped++;
        continue;
      }

      await this.syncRepo.save(
        this.syncRepo.create({
          company_id: companyId,
          connector_id: conn.id,
          device_id: dto.device_id ?? null,
          event_idempotency_key: evt.event_idempotency_key,
          local_sequence: String(evt.local_sequence),
          raw_payload: evt.raw_payload,
          parsed_weight_kg:
            evt.parsed_weight_kg !== undefined ? evt.parsed_weight_kg.toFixed(2) : null,
          event_timestamp: new Date(evt.event_timestamp),
          sync_status: 'SYNCED',
        }),
      );
      synced++;
    }

    conn.last_heartbeat_at = new Date();
    conn.status = 'ONLINE';
    await this.connRepo.save(conn);

    return { synced, duplicates_skipped: duplicatesSkipped, total_received: dto.events.length };
  }

  async createCalibration(companyId: string, actorUserId: string, dto: CreateM14CalibrationDto) {
    if (new Date(dto.expiry_date) <= new Date(dto.calibration_date)) {
      throw new BadRequestException('Calibration expiry_date must be after calibration_date');
    }
    const dev = await this.deviceRepo.findOne({
      where: { id: dto.device_id, company_id: companyId },
    });
    if (!dev) throw new NotFoundException('Weighbridge device not found');

    const dup = await this.calRepo.findOne({
      where: { company_id: companyId, certificate_no: dto.certificate_no.trim() },
    });
    if (dup) throw new ConflictException(`Calibration certificate '${dto.certificate_no}' already exists`);

    dev.last_calibration_date = dto.calibration_date;
    await this.deviceRepo.save(dev);

    return this.calRepo.save(
      this.calRepo.create({
        company_id: companyId,
        device_id: dev.id,
        certificate_no: dto.certificate_no.trim(),
        issuer: dto.issuer.trim(),
        calibration_date: dto.calibration_date,
        expiry_date: dto.expiry_date,
        verification_result: dto.verification_result,
        status: dto.verification_result === 'FAIL' ? 'FAILED' : 'VALID',
        reviewed_by: actorUserId,
        notes: dto.notes ?? null,
      }),
    );
  }

  async logTicketReprint(companyId: string, ticketId: string, actorUserId: string, reason: string) {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId, company_id: companyId } });
    if (!ticket) throw new NotFoundException('Weighbridge ticket not found');
    const log = await this.printRepo.save(
      this.printRepo.create({
        company_id: companyId,
        ticket_id: ticket.id,
        print_type: 'REPRINT',
        printed_by: actorUserId,
        reason: reason || 'Authorized operator reprint',
      }),
    );
    return { ticket_number: ticket.ticket_number, is_reprint: true, print_log: log };
  }

  async getDashboard(companyId: string) {
    const today = new Date().toISOString().slice(0, 10);
    const [devices, connectors, diagnostics, sessions, calibrations, syncEvents] =
      await Promise.all([
        this.deviceRepo.find({ where: { company_id: companyId }, order: { device_code: 'ASC' } }),
        this.connRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.diagRepo.find({ where: { company_id: companyId }, order: { captured_at: 'DESC' }, take: 50 }),
        this.sessRepo.find({ where: { company_id: companyId }, order: { started_at: 'DESC' }, take: 50 }),
        this.calRepo.find({ where: { company_id: companyId }, order: { expiry_date: 'ASC' } }),
        this.syncRepo.find({ where: { company_id: companyId }, order: { synced_at: 'DESC' }, take: 50 }),
      ]);

    const safeConnectors = connectors.map(({ api_token_hash: _omitted, ...rest }) => rest);
    const totalNetKg = sessions
      .filter((s) => s.status === 'COMPLETED')
      .reduce((sum, s) => sum + Number(s.net_weight_kg || 0), 0);

    return {
      hardware_verification_notice:
        'XK315A serial protocol requires raw RS232 sample capture & manual verification on physical hardware before marking protocol_verified=true.',
      summary: {
        registered_devices: devices.length,
        verified_protocol_devices: devices.filter((d) => d.protocol_verified).length,
        windows_connectors: safeConnectors.length,
        connectors_online: safeConnectors.filter((c) => c.status === 'ONLINE').length,
        sessions_total: sessions.length,
        completed_sessions: sessions.filter((s) => s.status === 'COMPLETED').length,
        electronic_sessions: sessions.filter((s) => s.source_mode === 'ELECTRONIC').length,
        manual_sessions: sessions.filter((s) => s.source_mode === 'MANUAL').length,
        total_net_weight_kg: round2(totalNetKg),
        raw_diagnostic_samples: diagnostics.length,
        calibrations_expired: calibrations.filter((c) => c.expiry_date < today).length,
        offline_sync_events: syncEvents.length,
      },
      devices,
      connectors: safeConnectors,
      diagnostics,
      sessions,
      calibrations,
      sync_events: syncEvents,
    };
  }
}
