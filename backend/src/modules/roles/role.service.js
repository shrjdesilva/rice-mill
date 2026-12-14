var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { Equal } from 'typeorm';
let RoleService = (() => {
    let _classDecorators = [Injectable()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var RoleService = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            RoleService = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        roleRepository;
        permissionRepository;
        userRoleRepository;
        userRepository;
        approvalAuthorityRepository;
        constructor(roleRepository, permissionRepository, userRoleRepository, userRepository, approvalAuthorityRepository) {
            this.roleRepository = roleRepository;
            this.permissionRepository = permissionRepository;
            this.userRoleRepository = userRoleRepository;
            this.userRepository = userRepository;
            this.approvalAuthorityRepository = approvalAuthorityRepository;
        }
        // Role CRUD operations
        async createRole(createRoleDto) {
            const existing = await this.roleRepository.findOneBy({
                name: createRoleDto.name,
                company_id: createRoleDto.company_id,
            });
            if (existing) {
                throw new ConflictException('Role with this name already exists in this company');
            }
            let permissions = [];
            if (createRoleDto.permission_ids && createRoleDto.permission_ids.length > 0) {
                permissions = await this.permissionRepository.findByIds(createRoleDto.permission_ids);
            }
            const role = this.roleRepository.create({
                ...createRoleDto,
                permissions,
            });
            return this.roleRepository.save(role);
        }
        async getRoleById(id) {
            const role = await this.roleRepository.findOne({
                where: { id: Equal(id) },
                relations: ['permissions', 'user_roles'],
            });
            if (!role) {
                throw new NotFoundException(`Role with ID ${id} not found`);
            }
            return role;
        }
        async getRolesByCompany(companyId) {
            return this.roleRepository.find({
                where: { company_id: Equal(companyId) },
                relations: ['permissions'],
            });
        }
        async updateRole(id, updateRoleDto) {
            const role = await this.getRoleById(id);
            if (role.is_system_role && updateRoleDto.name) {
                throw new ForbiddenException('Cannot rename system roles');
            }
            let permissions = role.permissions;
            if (updateRoleDto.permission_ids) {
                permissions = await this.permissionRepository.findByIds(updateRoleDto.permission_ids);
            }
            Object.assign(role, { ...updateRoleDto, permissions });
            return this.roleRepository.save(role);
        }
        async deactivateRole(id) {
            const role = await this.getRoleById(id);
            if (role.is_system_role) {
                throw new ForbiddenException('Cannot deactivate system roles');
            }
            role.status = 'inactive';
            return this.roleRepository.save(role);
        }
        // User role assignment
        async assignRoleToUser(assignRoleToUserDto) {
            const user = await this.userRepository.findOneBy({
                id: Equal(assignRoleToUserDto.user_id),
            });
            if (!user) {
                throw new NotFoundException(`User with ID ${assignRoleToUserDto.user_id} not found`);
            }
            const role = await this.getRoleById(assignRoleToUserDto.role_id);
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
        async delegateRole(delegateRoleDto) {
            if (delegateRoleDto.valid_until <= new Date()) {
                throw new ConflictException('Delegation expiry date must be in the future');
            }
            const user = await this.userRepository.findOneBy({
                id: Equal(delegateRoleDto.user_id),
            });
            if (!user) {
                throw new NotFoundException(`User with ID ${delegateRoleDto.user_id} not found`);
            }
            const role = await this.getRoleById(delegateRoleDto.role_id);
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
        async revokeDelegatedRole(userRoleId) {
            const userRole = await this.userRoleRepository.findOneBy({
                id: Equal(userRoleId),
            });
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
        async getUserRoles(userId) {
            return this.userRoleRepository.find({
                where: { user_id: Equal(userId), status: Equal('active') },
                relations: ['role', 'role.permissions'],
            });
        }
        // Approval authority management
        async createApprovalAuthority(createApprovalAuthorityDto) {
            const role = await this.getRoleById(createApprovalAuthorityDto.role_id);
            const authority = this.approvalAuthorityRepository.create(createApprovalAuthorityDto);
            return this.approvalAuthorityRepository.save(authority);
        }
        async getApprovalAuthoritiesByRole(roleId) {
            return this.approvalAuthorityRepository.find({
                where: { role_id: Equal(roleId), status: Equal('active') },
            });
        }
        async canApprove(userId, approvalType, scopeId, amount) {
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
    };
    return RoleService = _classThis;
})();
export { RoleService };
