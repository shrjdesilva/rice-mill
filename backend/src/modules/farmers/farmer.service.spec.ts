import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FarmerService } from './farmer.service.js';

function createFarmerService(duplicateMatches: any[] = []) {
  const qb = {
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue(duplicateMatches),
  };
  const farmerRepository = {
    createQueryBuilder: vi.fn().mockReturnValue(qb),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'farmer-1', ...v })),
    save: vi.fn(async (v) => v),
    findOne: vi.fn().mockResolvedValue({
      id: 'farmer-1',
      company_id: 'comp-1',
      farmer_code: 'FRM-00001',
      district: 'Polonnaruwa',
    }),
  };
  const farmRepository = {
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'farm-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  return {
    service: new FarmerService(
      farmerRepository as never,
      farmRepository as never,
      auditService as never,
    ),
    farmerRepository,
    farmRepository,
    auditService,
  };
}

describe('FarmerService (M11)', () => {
  it('assigns permanent sequential farmer_code (FRM-00001) and logs audit event', async () => {
    const { service, auditService } = createFarmerService([]);

    const farmer = await service.createFarmer('comp-1', 'user-1', {
      full_name: 'Nimal Bandara',
      nic_number: '851234567V',
      phone: '077 123 4567',
      district: 'Polonnaruwa',
    });

    expect(farmer.farmer_code).toBe('FRM-00001');
    expect(farmer.nic_number).toBe('851234567V');
    expect(farmer.phone).toBe('0771234567');
    expect(auditService.logAction).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'FARMER_REGISTERED',
        entity_type: 'farmer',
      }),
    );
  });

  it('prevents duplicate farmer registration matching NIC or phone', async () => {
    const { service, farmerRepository } = createFarmerService([
      { id: 'existing-1', farmer_code: 'FRM-00001', full_name: 'Nimal Bandara' },
    ]);

    await expect(
      service.createFarmer('comp-1', 'user-1', {
        full_name: 'Nimal B.',
        nic_number: '851234567V',
        phone: '0771234567',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(farmerRepository.save).not.toHaveBeenCalled();
  });

  it('creates a farm with sequential farm_code under the farmer', async () => {
    const { service } = createFarmerService([]);

    const farm = await service.createFarm('farmer-1', 'comp-1', 'user-1', {
      farm_name: 'Minneriya Track 4',
      gps_latitude: 8.0345,
      gps_longitude: 80.9012,
      land_area_acres: 4.5,
      primary_variety: 'Keeri Samba',
      expected_quantity_kg: 9500,
    });

    expect(farm.farm_code).toBe('FRM-00001-F01');
    expect(farm.expected_quantity_kg).toBe('9500.00');
  });
});
