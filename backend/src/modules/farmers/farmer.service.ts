import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FarmEntity, FarmerEntity } from './entities/farmer.entity.js';
import {
  CheckDuplicateFarmerDto,
  CreateFarmDto,
  CreateFarmerDto,
  ListFarmersDto,
  UpdateFarmDto,
  UpdateFarmerDto,
} from './dto/farmer.dto.js';
import { AuditService } from '../audit/audit.service.js';

function normalizeNic(nic?: string | null): string | null {
  if (!nic || !nic.trim()) return null;
  return nic.trim().toUpperCase().replace(/\s+/g, '');
}

function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-()]/g, '');
}

@Injectable()
export class FarmerService {
  constructor(
    @InjectRepository(FarmerEntity)
    private readonly farmerRepository: Repository<FarmerEntity>,
    @InjectRepository(FarmEntity)
    private readonly farmRepository: Repository<FarmEntity>,
    private readonly auditService: AuditService,
  ) {}

  async checkDuplicates(
    companyId: string,
    dto: CheckDuplicateFarmerDto,
    excludeFarmerId?: string,
  ): Promise<{ is_duplicate: boolean; matches: FarmerEntity[] }> {
    const nic = normalizeNic(dto.nic_number);
    const phone = dto.phone?.trim() ? normalizePhone(dto.phone) : null;
    const fullName = dto.full_name?.trim() || null;

    if (!nic && !phone && !fullName) {
      return { is_duplicate: false, matches: [] };
    }

    const qb = this.farmerRepository
      .createQueryBuilder('farmer')
      .where('farmer.company_id = :companyId', { companyId });

    if (excludeFarmerId) {
      qb.andWhere('farmer.id != :excludeFarmerId', { excludeFarmerId });
    }

    const conditions: string[] = [];
    const params: Record<string, string> = {};

    if (nic) {
      conditions.push('UPPER(farmer.nic_number) = :nic');
      params.nic = nic;
    }
    if (phone) {
      conditions.push('farmer.phone = :phone');
      params.phone = phone;
    }
    if (fullName && !nic && !phone) {
      conditions.push('LOWER(farmer.full_name) = LOWER(:fullName)');
      params.fullName = fullName;
    }

    if (conditions.length === 0) {
      return { is_duplicate: false, matches: [] };
    }

    qb.andWhere(`(${conditions.join(' OR ')})`, params);
    const matches = await qb.take(10).getMany();
    return { is_duplicate: matches.length > 0, matches };
  }

  async createFarmer(
    companyId: string,
    actorUserId: string,
    dto: CreateFarmerDto,
  ): Promise<FarmerEntity> {
    const nic = normalizeNic(dto.nic_number);
    const phone = normalizePhone(dto.phone);

    const dupCheck = await this.checkDuplicates(companyId, {
      nic_number: nic ?? undefined,
      phone,
    });
    if (dupCheck.is_duplicate) {
      const existing = dupCheck.matches[0];
      throw new ConflictException(
        `Duplicate farmer detected (${existing.farmer_code} – ${existing.full_name}) matching NIC or phone number`,
      );
    }

    const farmerCode = await this.generateNextFarmerCode(companyId);

    const farmer = this.farmerRepository.create({
      company_id: companyId,
      farmer_code: farmerCode,
      full_name: dto.full_name.trim(),
      nic_number: nic,
      phone,
      alternate_phone: dto.alternate_phone?.trim() || null,
      address: dto.address?.trim() || null,
      district: dto.district?.trim() || null,
      ds_division: dto.ds_division?.trim() || null,
      gn_division: dto.gn_division?.trim() || null,
      bank_name: dto.bank_name?.trim() || null,
      bank_branch: dto.bank_branch?.trim() || null,
      bank_account_number: dto.bank_account_number?.trim() || null,
      bank_account_holder: dto.bank_account_holder?.trim() || null,
      preferred_payment_method: dto.preferred_payment_method || 'CASH',
      status: 'active',
      notes: dto.notes?.trim() || null,
      created_by: actorUserId,
    });

    const saved = await this.farmerRepository.save(farmer);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARMER_REGISTERED',
      entity_type: 'farmer',
      entity_id: saved.id,
      new_values: {
        farmer_code: saved.farmer_code,
        full_name: saved.full_name,
        nic_number: saved.nic_number,
        phone: saved.phone,
        district: saved.district,
      },
    });

    return saved;
  }

  async listFarmers(
    companyId: string,
    filters: ListFarmersDto = {},
  ): Promise<{ data: FarmerEntity[]; total: number; page: number; limit: number }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;

    const qb = this.farmerRepository
      .createQueryBuilder('farmer')
      .leftJoinAndSelect('farmer.farms', 'farm')
      .where('farmer.company_id = :companyId', { companyId })
      .orderBy('farmer.farmer_code', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.status?.trim()) {
      qb.andWhere('farmer.status = :status', { status: filters.status.trim() });
    }
    if (filters.district?.trim()) {
      qb.andWhere('farmer.district = :district', { district: filters.district.trim() });
    }
    if (filters.search?.trim()) {
      const q = `%${filters.search.trim()}%`;
      qb.andWhere(
        '(farmer.farmer_code LIKE :q OR farmer.full_name LIKE :q OR farmer.nic_number LIKE :q OR farmer.phone LIKE :q)',
        { q },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async getFarmerById(id: string, companyId: string): Promise<FarmerEntity> {
    const farmer = await this.farmerRepository.findOne({
      where: { id, company_id: companyId },
      relations: ['farms'],
    });
    if (!farmer) {
      throw new NotFoundException('Farmer not found in this company');
    }
    return farmer;
  }

  async updateFarmer(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: UpdateFarmerDto,
  ): Promise<FarmerEntity> {
    const farmer = await this.getFarmerById(id, companyId);
    const nextNic =
      dto.nic_number !== undefined ? normalizeNic(dto.nic_number) : farmer.nic_number;
    const nextPhone =
      dto.phone !== undefined ? normalizePhone(dto.phone) : farmer.phone;

    if (dto.nic_number !== undefined || dto.phone !== undefined) {
      const dupCheck = await this.checkDuplicates(
        companyId,
        { nic_number: nextNic ?? undefined, phone: nextPhone },
        farmer.id,
      );
      if (dupCheck.is_duplicate) {
        const existing = dupCheck.matches[0];
        throw new ConflictException(
          `Another farmer (${existing.farmer_code} – ${existing.full_name}) already uses this NIC or phone number`,
        );
      }
    }

    const oldValues = {
      full_name: farmer.full_name,
      nic_number: farmer.nic_number,
      phone: farmer.phone,
      status: farmer.status,
    };

    Object.assign(farmer, {
      full_name: dto.full_name?.trim() ?? farmer.full_name,
      nic_number: nextNic,
      phone: nextPhone,
      alternate_phone:
        dto.alternate_phone !== undefined
          ? dto.alternate_phone.trim() || null
          : farmer.alternate_phone,
      address: dto.address !== undefined ? dto.address.trim() || null : farmer.address,
      district: dto.district !== undefined ? dto.district.trim() || null : farmer.district,
      ds_division:
        dto.ds_division !== undefined ? dto.ds_division.trim() || null : farmer.ds_division,
      gn_division:
        dto.gn_division !== undefined ? dto.gn_division.trim() || null : farmer.gn_division,
      bank_name: dto.bank_name !== undefined ? dto.bank_name.trim() || null : farmer.bank_name,
      bank_branch:
        dto.bank_branch !== undefined ? dto.bank_branch.trim() || null : farmer.bank_branch,
      bank_account_number:
        dto.bank_account_number !== undefined
          ? dto.bank_account_number.trim() || null
          : farmer.bank_account_number,
      bank_account_holder:
        dto.bank_account_holder !== undefined
          ? dto.bank_account_holder.trim() || null
          : farmer.bank_account_holder,
      preferred_payment_method:
        dto.preferred_payment_method ?? farmer.preferred_payment_method,
      status: dto.status ?? farmer.status,
      notes: dto.notes !== undefined ? dto.notes.trim() || null : farmer.notes,
    });

    const saved = await this.farmerRepository.save(farmer);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARMER_UPDATED',
      entity_type: 'farmer',
      entity_id: saved.id,
      old_values: oldValues,
      new_values: {
        full_name: saved.full_name,
        nic_number: saved.nic_number,
        phone: saved.phone,
        status: saved.status,
      },
    });

    return saved;
  }

  async listFarmsByFarmer(farmerId: string, companyId: string): Promise<FarmEntity[]> {
    await this.getFarmerById(farmerId, companyId);
    return this.farmRepository.find({
      where: { farmer_id: farmerId, company_id: companyId },
      order: { farm_code: 'ASC' },
    });
  }

  async createFarm(
    farmerId: string,
    companyId: string,
    actorUserId: string,
    dto: CreateFarmDto,
  ): Promise<FarmEntity> {
    const farmer = await this.getFarmerById(farmerId, companyId);
    const existingCount = await this.farmRepository.count({
      where: { farmer_id: farmer.id, company_id: companyId },
      withDeleted: true,
    });
    const farmCode = `${farmer.farmer_code}-F${String(existingCount + 1).padStart(2, '0')}`;

    const farm = this.farmRepository.create({
      company_id: companyId,
      farmer_id: farmer.id,
      farm_code: farmCode,
      farm_name: dto.farm_name.trim(),
      location_village: dto.location_village?.trim() || null,
      district: dto.district?.trim() || farmer.district,
      gps_latitude: dto.gps_latitude != null ? String(dto.gps_latitude) : null,
      gps_longitude: dto.gps_longitude != null ? String(dto.gps_longitude) : null,
      land_area_acres:
        dto.land_area_acres != null ? dto.land_area_acres.toFixed(2) : null,
      primary_variety: dto.primary_variety?.trim() || null,
      expected_harvest_date: dto.expected_harvest_date || null,
      expected_quantity_kg:
        dto.expected_quantity_kg != null ? dto.expected_quantity_kg.toFixed(2) : null,
      irrigation_type: dto.irrigation_type?.trim() || null,
      status: 'active',
      notes: dto.notes?.trim() || null,
    });

    const saved = await this.farmRepository.save(farm);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARM_REGISTERED',
      entity_type: 'farm',
      entity_id: saved.id,
      new_values: {
        farmer_id: farmer.id,
        farm_code: saved.farm_code,
        farm_name: saved.farm_name,
        primary_variety: saved.primary_variety,
        expected_quantity_kg: saved.expected_quantity_kg,
      },
    });

    return saved;
  }

  async updateFarm(
    farmerId: string,
    farmId: string,
    companyId: string,
    actorUserId: string,
    dto: UpdateFarmDto,
  ): Promise<FarmEntity> {
    await this.getFarmerById(farmerId, companyId);
    const farm = await this.farmRepository.findOne({
      where: { id: farmId, farmer_id: farmerId, company_id: companyId },
    });
    if (!farm) {
      throw new NotFoundException('Farm not found for this farmer');
    }

    Object.assign(farm, {
      farm_name: dto.farm_name?.trim() ?? farm.farm_name,
      location_village:
        dto.location_village !== undefined
          ? dto.location_village.trim() || null
          : farm.location_village,
      district: dto.district !== undefined ? dto.district.trim() || null : farm.district,
      gps_latitude:
        dto.gps_latitude !== undefined ? String(dto.gps_latitude) : farm.gps_latitude,
      gps_longitude:
        dto.gps_longitude !== undefined ? String(dto.gps_longitude) : farm.gps_longitude,
      land_area_acres:
        dto.land_area_acres !== undefined
          ? dto.land_area_acres.toFixed(2)
          : farm.land_area_acres,
      primary_variety:
        dto.primary_variety !== undefined
          ? dto.primary_variety.trim() || null
          : farm.primary_variety,
      expected_harvest_date:
        dto.expected_harvest_date !== undefined
          ? dto.expected_harvest_date || null
          : farm.expected_harvest_date,
      expected_quantity_kg:
        dto.expected_quantity_kg !== undefined
          ? dto.expected_quantity_kg.toFixed(2)
          : farm.expected_quantity_kg,
      irrigation_type:
        dto.irrigation_type !== undefined
          ? dto.irrigation_type.trim() || null
          : farm.irrigation_type,
      status: dto.status ?? farm.status,
      notes: dto.notes !== undefined ? dto.notes.trim() || null : farm.notes,
    });

    const saved = await this.farmRepository.save(farm);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARM_UPDATED',
      entity_type: 'farm',
      entity_id: saved.id,
      new_values: {
        farm_code: saved.farm_code,
        farm_name: saved.farm_name,
        primary_variety: saved.primary_variety,
        expected_quantity_kg: saved.expected_quantity_kg,
        status: saved.status,
      },
    });

    return saved;
  }

  private async generateNextFarmerCode(companyId: string): Promise<string> {
    const count = await this.farmerRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    return `FRM-${String(count + 1).padStart(5, '0')}`;
  }
}
