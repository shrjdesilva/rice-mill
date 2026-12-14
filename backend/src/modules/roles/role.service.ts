import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RoleEntity, PermissionEntity, UserRoleEntity, ApprovalAuthorityEntity } from './entities/role.entity.js';
import { UserEntity } from '../auth/entities/user.entity.js';
import { CreateRoleDto, UpdateRoleDto, AssignRoleToUserDto, DelegateRoleDto, CreateApprovalAuthorityDto } from './dto/role.dto.js';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(RoleEntity)
    private roleRepository: Repository<RoleEntity>,
    @InjectRepository(PermissionEntity)
    private permissionRepository: Repository<PermissionEntity>,
    @InjectRepository(UserRoleEntity)
    private userRoleRepository: Repository<UserRoleEntity>,
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(ApprovalAuthorityEntity)
    private approvalAuthorityRepository: Repository<ApprovalAuthorityEntity>,
  ) {}

  // Role CRUD operations
  async createRole(createRoleDto: CreateRoleDto): Promise<RoleEntity> {
    const existing = await this.roleRepository.findOneBy({
      name: createRoleDto.name,
      company_id: createRoleDto.company_id,
    } as any);

    if (existing) {
      throw new ConflictException('Role with this name already exists in this company');
    }

    let permissions: PermissionEntity[] = [];
    if (createRoleDto.permission_ids && createRoleDto.permission_ids.length > 0) {
      permissions = await this.permissionRepository.findBy({
        id: In(createRoleDto.permission_ids),
      });
    }

    const role = this.roleRepository.create({
      ...createRoleDto,
      permissions,
    });

    return this.roleRepository.save(role);
  }

  async getRoleById(id: string): Promise<RoleEntity> {
    const role = await this.roleRepository.findOne({
      where: { id } as any,
      relations: ['permissions', 'user_roles'],
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async getRolesByCompany(companyId: string): Promise<RoleEntity[]> {
    return this.roleRepository.find({
      where: { company_id: companyId } as any,
      relations: ['permissions'],
    });
  }

  async updateRole(id: string, updateRoleDto: UpdateRoleDto): Promise<RoleEntity> {
    const role = await this.getRoleById(id);

    if (role.is_system_role && updateRoleDto.name) {
      throw new ForbiddenException('Cannot rename system roles');
    }

    let permissions = role.permissions;
    if (updateRoleDto.permission_ids) {
      permissions =
        updateRoleDto.permission_ids.length > 0
          ? await this.permissionRepository.findBy({
              id: In(updateRoleDto.permission_ids),
            })
          : [];
    }

    Object.assign(role, { ...updateRoleDto, permissions });
    return this.roleRepository.save(role);
  }

  async deactivateRole(id: string): Promise<RoleEntity> {
    const role = await this.getRoleById(id);

    if (role.is_system_role) {
      throw new ForbiddenException('Cannot deactivate system roles');
    }

    role.status = 'inactive';
    return this.roleRepository.save(role);
  }

  // User role assignment
  async assignRoleToUser(assignRoleToUserDto: AssignRoleToUserDto): Promise<UserRoleEntity> {
    const user = await this.userRepository.findOneBy({
      id: assignRoleToUserDto.user_id,
    } as any);

    if (!user) {
      throw new NotFoundException(`User with ID ${assignRoleToUserDto.user_id} not found`);
    }

    const role = await this.getRoleById(assignRoleToUserDto.role_id);
    if (user.company_id !== role.company_id) {
      throw new ConflictException('User and role must belong to the same company');
    }

    const userRole = this.userRoleRepository.create({
      user_id: assignRoleToUserDto.user_id,
      role_id: assignRoleToUserDto.role_id,
      valid_from: assignRoleToUserDto.valid_from || new Date(),
      valid_until: assignRoleToUserDto.valid_until,
      status: 'active',
    });

    return this.userRoleRepository.save(userRole);
  }

  // Role delegation with expiry
  async delegateRole(delegateRoleDto: DelegateRoleDto): Promise<UserRoleEntity> {
    if (delegateRoleDto.valid_until <= new Date()) {
      throw new ConflictException('Delegation expiry date must be in the future');
    }

    const user = await this.userRepository.findOneBy({
      id: delegateRoleDto.user_id,
    } as any);

    if (!user) {
      throw new NotFoundException(`User with ID ${delegateRoleDto.user_id} not found`);
    }

    const role = await this.getRoleById(delegateRoleDto.role_id);
    if (user.company_id !== role.company_id) {
      throw new ConflictException('User and role must belong to the same company');
    }

    const userRole = this.userRoleRepository.create({
      user_id: delegateRoleDto.user_id,
      role_id: delegateRoleDto.role_id,
      valid_from: new Date(),
      valid_until: delegateRoleDto.valid_until,
      status: 'temporary_delegated',
      delegated_by: delegateRoleDto.delegated_by,
      delegation_reason: delegateRoleDto.delegation_reason,
    });

    return this.userRoleRepository.save(userRole);
  }

  async revokeDelegatedRole(userRoleId: string): Promise<void> {
    const userRole = await this.userRoleRepository.findOneBy({
      id: userRoleId,
    } as any);

    if (!userRole) {
      throw new NotFoundException(`User role assignment not found`);
    }

    if (userRole.status !== 'temporary_delegated') {
      throw new ForbiddenException('Can only revoke delegated roles');
    }

    userRole.valid_until = new Date();
    userRole.status = 'expired';
    await this.userRoleRepository.save(userRole);
  }

  async getUserRoles(userId: string): Promise<UserRoleEntity[]> {
    const now = new Date();
    const assignments = await this.userRoleRepository.find({
      where: {
        user_id: userId,
        status: In(['active', 'temporary_delegated']),
      } as any,
      relations: ['role', 'role.permissions'],
    });
    return assignments.filter(
      (assignment) =>
        (!assignment.valid_from || assignment.valid_from <= now) &&
        (!assignment.valid_until || assignment.valid_until > now),
    );
  }

  // Approval authority management
  async createApprovalAuthority(createApprovalAuthorityDto: CreateApprovalAuthorityDto): Promise<ApprovalAuthorityEntity> {
    const role = await this.getRoleById(createApprovalAuthorityDto.role_id);

    const authority = this.approvalAuthorityRepository.create(createApprovalAuthorityDto);
    return this.approvalAuthorityRepository.save(authority);
  }

  async getApprovalAuthoritiesByRole(roleId: string): Promise<ApprovalAuthorityEntity[]> {
    return this.approvalAuthorityRepository.find({
      where: { role_id: roleId, status: 'active' } as any,
    });
  }

  async canApprove(userId: string, approvalType: string, scopeId?: string, amount?: number): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);

    for (const userRole of userRoles) {
      const authorities = await this.getApprovalAuthoritiesByRole(userRole.role_id);

      for (const authority of authorities) {
        if (authority.approval_type === approvalType) {
          if (authority.scope_type === 'global' || authority.scope_id === scopeId) {
            if (authority.amount_limit === null || amount === undefined || amount <= authority.amount_limit) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }
}
