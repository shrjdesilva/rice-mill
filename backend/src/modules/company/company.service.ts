import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyEntity, MillEntity, BranchEntity, WarehouseEntity } from './entities/company.entity.js';
import { CreateCompanyDto, UpdateCompanyDto, CreateMillDto, UpdateMillDto, CreateBranchDto, UpdateBranchDto, CreateWarehouseDto, UpdateWarehouseDto } from './dto/company.dto.js';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(CompanyEntity)
    private companyRepository: Repository<CompanyEntity>,
    @InjectRepository(MillEntity)
    private millRepository: Repository<MillEntity>,
    @InjectRepository(BranchEntity)
    private branchRepository: Repository<BranchEntity>,
    @InjectRepository(WarehouseEntity)
    private warehouseRepository: Repository<WarehouseEntity>,
  ) {}

  async createCompany(createCompanyDto: CreateCompanyDto): Promise<CompanyEntity> {
    const existing = await this.companyRepository.findOneBy({
      name: createCompanyDto.name,
    } as any);

    if (existing) {
      throw new ConflictException('Company with this name already exists');
    }

    const company = this.companyRepository.create(createCompanyDto);
    return this.companyRepository.save(company);
  }

  async getCompanyById(id: string): Promise<CompanyEntity> {
    const company = await this.companyRepository.findOne({
      where: { id } as any,
      relations: ['mills'],
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    return company;
  }

  async listCompanies(): Promise<CompanyEntity[]> {
    return this.companyRepository.find({
      relations: ['mills'],
    });
  }

  async updateCompany(id: string, updateCompanyDto: UpdateCompanyDto): Promise<CompanyEntity> {
    const company = await this.getCompanyById(id);

    if (updateCompanyDto.name && updateCompanyDto.name !== company.name) {
      const existing = await this.companyRepository.findOneBy({
        name: updateCompanyDto.name,
      } as any);
      if (existing) {
        throw new ConflictException('Another company with this name already exists');
      }
    }

    Object.assign(company, updateCompanyDto);
    return this.companyRepository.save(company);
  }

  async deleteCompany(id: string): Promise<{ message: string }> {
    const company = await this.getCompanyById(id);
    company.status = 'inactive';
    await this.companyRepository.save(company);
    await this.companyRepository.softRemove(company);
    return { message: 'Company deactivated and archived' };
  }

  // Mill operations
  async listMills(): Promise<MillEntity[]> {
    return this.millRepository.find({
      relations: ['company', 'branches'],
      order: { name: 'ASC' },
    });
  }

  async createMill(createMillDto: CreateMillDto): Promise<MillEntity> {
    const company = await this.getCompanyById(createMillDto.company_id);

    const mill = this.millRepository.create({
      ...createMillDto,
      company,
    });

    return this.millRepository.save(mill);
  }

  async updateMill(id: string, updateMillDto: UpdateMillDto): Promise<MillEntity> {
    const mill = await this.getMillById(id);
    Object.assign(mill, updateMillDto);
    return this.millRepository.save(mill);
  }

  async deleteMill(id: string): Promise<{ message: string }> {
    const mill = await this.getMillById(id);
    mill.status = 'inactive';
    await this.millRepository.save(mill);
    await this.millRepository.softRemove(mill);
    return { message: 'Mill deactivated and archived' };
  }

  async getMillById(id: string): Promise<MillEntity> {
    const mill = await this.millRepository.findOne({
      where: { id } as any,
      relations: ['company', 'branches'],
    });

    if (!mill) {
      throw new NotFoundException(`Mill with ID ${id} not found`);
    }

    return mill;
  }

  async getMillsByCompany(companyId: string): Promise<MillEntity[]> {
    return this.millRepository.find({
      where: { company_id: companyId } as any,
      relations: ['branches'],
    });
  }

  // Branch operations
  async listBranches(millId?: string): Promise<BranchEntity[]> {
    return this.branchRepository.find({
      where: millId ? ({ mill_id: millId } as any) : undefined,
      relations: ['mill', 'warehouses'],
      order: { name: 'ASC' },
    });
  }

  async createBranch(createBranchDto: CreateBranchDto): Promise<BranchEntity> {
    const mill = await this.getMillById(createBranchDto.mill_id);

    const branch = this.branchRepository.create({
      ...createBranchDto,
      mill,
    });

    return this.branchRepository.save(branch);
  }

  async updateBranch(id: string, updateBranchDto: UpdateBranchDto): Promise<BranchEntity> {
    const branch = await this.getBranchById(id);
    Object.assign(branch, updateBranchDto);
    return this.branchRepository.save(branch);
  }

  async getBranchById(id: string): Promise<BranchEntity> {
    const branch = await this.branchRepository.findOne({
      where: { id } as any,
      relations: ['mill', 'warehouses'],
    });

    if (!branch) {
      throw new NotFoundException(`Branch with ID ${id} not found`);
    }

    return branch;
  }

  // Warehouse operations
  async listWarehouses(branchId?: string): Promise<WarehouseEntity[]> {
    return this.warehouseRepository.find({
      where: branchId ? ({ branch_id: branchId } as any) : undefined,
      relations: ['branch', 'branch.mill'],
      order: { name: 'ASC' },
    });
  }

  async createWarehouse(createWarehouseDto: CreateWarehouseDto): Promise<WarehouseEntity> {
    const branch = await this.getBranchById(createWarehouseDto.branch_id);

    const warehouse = this.warehouseRepository.create({
      ...createWarehouseDto,
      branch,
    });

    return this.warehouseRepository.save(warehouse);
  }

  async updateWarehouse(
    id: string,
    updateWarehouseDto: UpdateWarehouseDto,
  ): Promise<WarehouseEntity> {
    const warehouse = await this.getWarehouseById(id);
    Object.assign(warehouse, updateWarehouseDto);
    return this.warehouseRepository.save(warehouse);
  }

  async getWarehouseById(id: string): Promise<WarehouseEntity> {
    const warehouse = await this.warehouseRepository.findOne({
      where: { id } as any,
      relations: ['branch'],
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return warehouse;
  }

  async getWarehousesByBranch(branchId: string): Promise<WarehouseEntity[]> {
    return this.warehouseRepository.find({
      where: { branch_id: branchId } as any,
    });
  }
}
