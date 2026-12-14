import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PermissionEntity } from '../roles/entities/role.entity.js';
import { CreatePermissionDto, ListPermissionsDto } from './dto/permission.dto.js';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(PermissionEntity)
    private permissionRepository: Repository<PermissionEntity>,
  ) {}

  async createPermission(createPermissionDto: CreatePermissionDto): Promise<PermissionEntity> {
    const existing = await this.permissionRepository.findOneBy({
      module: createPermissionDto.module,
      action: createPermissionDto.action,
    } as any);

    if (existing) {
      throw new ConflictException(`Permission ${createPermissionDto.module}:${createPermissionDto.action} already exists`);
    }

    const permission = this.permissionRepository.create(createPermissionDto);
    return this.permissionRepository.save(permission);
  }

  async getPermissionById(id: string): Promise<PermissionEntity> {
    const permission = await this.permissionRepository.findOneBy({
      id,
    } as any);

    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }

    return permission;
  }

  async listPermissions(filters?: ListPermissionsDto): Promise<PermissionEntity[]> {
    const query = this.permissionRepository.createQueryBuilder('permission');

    if (filters?.module) {
      query.andWhere('permission.module = :module', { module: filters.module });
    }

    if (filters?.action) {
      query.andWhere('permission.action = :action', { action: filters.action });
    }

    if (filters?.status) {
      query.andWhere('permission.status = :status', { status: filters.status });
    } else {
      query.andWhere('permission.status = :status', { status: 'active' });
    }

    return query.orderBy('permission.module', 'ASC').addOrderBy('permission.action', 'ASC').getMany();
  }

  async getAllPermissions(): Promise<PermissionEntity[]> {
    return this.permissionRepository.find({
      order: {
        module: 'ASC',
        action: 'ASC',
      },
    });
  }

  async getPermissionsByModule(module: string): Promise<PermissionEntity[]> {
    return this.permissionRepository.find({
      where: { module, status: 'active' } as any,
      order: { action: 'ASC' },
    });
  }

  async seedDefaultPermissions(): Promise<void> {
    const defaultPermissions = [
      // Company Management (M01 Granular Permissions)
      { module: 'company', action: 'view', description: 'View company directory and profile' },
      { module: 'company', action: 'create', description: 'Register new legal company' },
      { module: 'company', action: 'edit', description: 'Edit company registration details' },
      { module: 'company', action: 'configure', description: 'Configure company settings' },
      { module: 'company', action: 'submit', description: 'Submit company for approval' },
      { module: 'company', action: 'approve', description: 'Approve company registration or status change' },
      { module: 'company', action: 'reject', description: 'Reject company approval request' },
      { module: 'company', action: 'suspend', description: 'Suspend active company' },
      { module: 'company', action: 'reactivate', description: 'Reactivate suspended or inactive company' },
      { module: 'company', action: 'close', description: 'Close legal company entity' },
      { module: 'company', action: 'documents.view', description: 'View company legal documents' },
      { module: 'company', action: 'documents.upload', description: 'Upload company document versions' },
      { module: 'company', action: 'documents.verify', description: 'Verify company legal documents' },
      { module: 'company', action: 'directors.manage', description: 'Manage company directors and signatories' },
      { module: 'company', action: 'ownership.manage', description: 'Manage shareholders and ownership records' },
      { module: 'company', action: 'branding.manage', description: 'Manage company branding and templates' },
      { module: 'company', action: 'financial_identity.view', description: 'View company financial identity' },
      { module: 'company', action: 'financial_identity.manage', description: 'Manage company financial identity' },
      { module: 'company', action: 'reports.view', description: 'View M01 company reports' },
      { module: 'company', action: 'audit.view', description: 'View M01 company audit history' },

      // Mill & Branch Management (M02 Granular Permissions)
      { module: 'mill', action: 'view', description: 'View mill directory and profiles' },
      { module: 'mill', action: 'create', description: 'Register new mill' },
      { module: 'mill', action: 'edit', description: 'Edit mill details' },
      { module: 'mill', action: 'submit', description: 'Submit mill for approval' },
      { module: 'mill', action: 'approve', description: 'Approve mill registration or status change' },
      { module: 'mill', action: 'suspend', description: 'Suspend or shutdown mill' },
      { module: 'mill', action: 'reactivate', description: 'Reopen or reactivate mill' },
      { module: 'mill', action: 'close', description: 'Permanently close mill' },
      { module: 'mill', action: 'capacity.manage', description: 'Manage mill capacity records' },
      { module: 'mill', action: 'infrastructure.manage', description: 'Manage mill infrastructure' },
      { module: 'mill', action: 'operating_schedule.manage', description: 'Manage mill operating schedules and shifts' },
      { module: 'mill', action: 'department.manage', description: 'Manage mill departments' },
      { module: 'mill', action: 'employee_assignment.manage', description: 'Manage employee workplace assignments' },
      { module: 'mill', action: 'transfer.view', description: 'View and manage inter-mill transfers' },
      { module: 'mill', action: 'reports.view', description: 'View M02 mill reports' },
      { module: 'mill', action: 'audit.view', description: 'View M02 mill audit history' },
      { module: 'branch', action: 'view', description: 'View branches and Head Office' },
      { module: 'branch', action: 'create', description: 'Register new branch' },
      { module: 'branch', action: 'edit', description: 'Edit branch details' },
      { module: 'branch', action: 'approve', description: 'Approve branch registration' },
      { module: 'branch', action: 'close', description: 'Close branch' },

      // Warehouse & Location Management (M03 Granular Permissions)
      { module: 'warehouse', action: 'view', description: 'View warehouses, zones, and bins' },
      { module: 'warehouse', action: 'create', description: 'Register new warehouse' },
      { module: 'warehouse', action: 'edit', description: 'Edit warehouse details' },
      { module: 'warehouse', action: 'zones.manage', description: 'Manage warehouse stock zones' },
      { module: 'warehouse', action: 'bins.manage', description: 'Manage storage bins and capacity' },
      { module: 'warehouse', action: 'transfer.create', description: 'Create warehouse transfer requests' },
      { module: 'warehouse', action: 'transfer.approve', description: 'Approve warehouse transfers (SoD)' },
      { module: 'warehouse', action: 'audit.manage', description: 'Record warehouse physical cycle counts and audits' },

      // Employee and organization management
      { module: 'employees', action: 'view', description: 'View employees and organization structure' },
      { module: 'employees', action: 'create', description: 'Create employees' },
      { module: 'employees', action: 'edit', description: 'Edit or terminate employees' },
      { module: 'employees', action: 'configure', description: 'Manage departments and designations' },
      { module: 'employees', action: 'advances.manage', description: 'Manage and approve employee salary advances' },
      { module: 'employees', action: 'loans.manage', description: 'Manage and approve employee loans' },
      { module: 'employees', action: 'performance.manage', description: 'Record employee performance reviews' },
      { module: 'employees', action: 'documents.manage', description: 'Manage employee HR documents' },

      // User Management
      { module: 'user', action: 'view', description: 'View user details' },
      { module: 'user', action: 'create', description: 'Create new user' },
      { module: 'user', action: 'edit', description: 'Edit user details' },
      { module: 'user', action: 'delete', description: 'Delete user (soft delete)' },

      // Role Management
      { module: 'role', action: 'view', description: 'View roles' },
      { module: 'role', action: 'create', description: 'Create new role' },
      { module: 'role', action: 'edit', description: 'Edit role' },
      { module: 'role', action: 'delete', description: 'Delete role' },

      // Permission Management
      { module: 'permission', action: 'view', description: 'View permissions' },
      { module: 'permission', action: 'configure', description: 'Configure permissions' },

      // Procurement
      { module: 'procurement', action: 'view', description: 'View procurement details' },
      { module: 'procurement', action: 'create', description: 'Create procurement' },
      { module: 'procurement', action: 'edit', description: 'Edit procurement' },
      { module: 'procurement', action: 'verify', description: 'Verify procurement' },
      { module: 'procurement', action: 'approve', description: 'Approve procurement' },
      { module: 'procurement', action: 'post', description: 'Post procurement to ledger' },

      // Inventory
      { module: 'inventory', action: 'view', description: 'View inventory' },
      { module: 'inventory', action: 'create', description: 'Create inventory transaction' },
      { module: 'inventory', action: 'edit', description: 'Edit inventory' },
      { module: 'inventory', action: 'verify', description: 'Verify inventory count' },

      // Production
      { module: 'production', action: 'view', description: 'View production batches' },
      { module: 'production', action: 'create', description: 'Create production batch' },
      { module: 'production', action: 'edit', description: 'Edit production batch' },
      { module: 'production', action: 'approve', description: 'Approve production output' },

      // Quality & Finished Goods
      { module: 'quality', action: 'view', description: 'View quality inspections' },
      { module: 'quality', action: 'create', description: 'Create quality inspections' },
      { module: 'quality', action: 'approve', description: 'Approve quality dispositions' },
      { module: 'finished_goods', action: 'view', description: 'View finished-goods lots' },
      { module: 'finished_goods', action: 'create', description: 'Create and package finished goods' },
      { module: 'finished_goods', action: 'edit', description: 'Update finished-goods records' },

      // Sales
      { module: 'sales', action: 'view', description: 'View sales orders' },
      { module: 'sales', action: 'create', description: 'Create sales order' },
      { module: 'sales', action: 'edit', description: 'Edit sales order' },
      { module: 'sales', action: 'approve', description: 'Approve sales order' },

      // Finance & Accounting
      { module: 'finance', action: 'view', description: 'View financial reports' },
      { module: 'finance', action: 'post', description: 'Post journal entries' },
      { module: 'finance', action: 'approve', description: 'Approve financial transactions' },
      { module: 'finance', action: 'configure', description: 'Configure chart of accounts' },

      // Audit & Reports
      { module: 'audit', action: 'view', description: 'View audit logs' },
      { module: 'report', action: 'view', description: 'View reports' },
      { module: 'report', action: 'export', description: 'Export reports' },
      {
        module: 'operations_dashboard',
        action: 'view',
        description: 'View operations dashboard for explicitly assigned mills',
      },
    ];

    for (const perm of defaultPermissions) {
      const existing = await this.permissionRepository.findOneBy({
        module: perm.module,
        action: perm.action,
      } as any);

      if (!existing) {
        const permission = this.permissionRepository.create({
          ...perm,
          status: 'active',
        });
        await this.permissionRepository.save(permission);
      }
    }
  }
}
