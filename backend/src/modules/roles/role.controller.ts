import { Controller, Get, Post, Body, Param, Put, UseGuards } from '@nestjs/common';
import { RoleService } from './role.service.js';
import { CreateRoleDto, UpdateRoleDto, AssignRoleToUserDto, DelegateRoleDto, CreateApprovalAuthorityDto } from './dto/role.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@Controller('api/v1/roles')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('system_admin', 'view')
export class RoleController {
  constructor(private roleService: RoleService) {}

  @Post()
  async createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.createRole(createRoleDto);
  }

  @Get()
  async listRoles(@CurrentUser('companyId') companyId: string) {
    return this.roleService.getRolesByCompany(companyId);
  }

  @Get(':id')
  async getRole(@Param('id') id: string) {
    return this.roleService.getRoleById(id);
  }

  @Get('company/:companyId')
  async getRolesByCompany(@Param('companyId') companyId: string) {
    return this.roleService.getRolesByCompany(companyId);
  }

  @Put(':id')
  async updateRole(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.roleService.updateRole(id, updateRoleDto);
  }

  @Post(':id/deactivate')
  async deactivateRole(@Param('id') id: string) {
    return this.roleService.deactivateRole(id);
  }

  // User role assignment
  @Post('assign-to-user')
  async assignRoleToUser(@Body() assignRoleToUserDto: AssignRoleToUserDto) {
    return this.roleService.assignRoleToUser(assignRoleToUserDto);
  }

  @Post('delegate')
  async delegateRole(@Body() delegateRoleDto: DelegateRoleDto) {
    return this.roleService.delegateRole(delegateRoleDto);
  }

  @Post('revoke-delegation/:userRoleId')
  async revokeDelegation(@Param('userRoleId') userRoleId: string) {
    await this.roleService.revokeDelegatedRole(userRoleId);
    return { message: 'Role delegation revoked' };
  }

  @Get('user/:userId/roles')
  async getUserRoles(@Param('userId') userId: string) {
    return this.roleService.getUserRoles(userId);
  }

  // Approval Authority
  @Post('approval-authority')
  async createApprovalAuthority(@Body() createApprovalAuthorityDto: CreateApprovalAuthorityDto) {
    return this.roleService.createApprovalAuthority(createApprovalAuthorityDto);
  }

  @Get('approval-authority/:roleId')
  async getApprovalAuthorities(@Param('roleId') roleId: string) {
    return this.roleService.getApprovalAuthoritiesByRole(roleId);
  }

  @Post('check-approval')
  async checkApprovalAuthority(@Body() body: { user_id: string; approval_type: string; scope_id?: string; amount?: number }) {
    const canApprove = await this.roleService.canApprove(body.user_id, body.approval_type, body.scope_id, body.amount);
    return { can_approve: canApprove };
  }
}
