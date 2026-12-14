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
import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { Equal } from 'typeorm';
let PermissionService = (() => {
    let _classDecorators = [Injectable()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var PermissionService = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            PermissionService = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        permissionRepository;
        constructor(permissionRepository) {
            this.permissionRepository = permissionRepository;
        }
        async createPermission(createPermissionDto) {
            const existing = await this.permissionRepository.findOneBy({
                module: createPermissionDto.module,
                action: createPermissionDto.action,
            });
            if (existing) {
                throw new ConflictException(`Permission ${createPermissionDto.module}:${createPermissionDto.action} already exists`);
            }
            const permission = this.permissionRepository.create(createPermissionDto);
            return this.permissionRepository.save(permission);
        }
        async getPermissionById(id) {
            const permission = await this.permissionRepository.findOneBy({
                id: Equal(id),
            });
            if (!permission) {
                throw new NotFoundException(`Permission with ID ${id} not found`);
            }
            return permission;
        }
        async listPermissions(filters) {
            const query = this.permissionRepository.createQueryBuilder('permission');
            if (filters?.module) {
                query.andWhere('permission.module = :module', { module: filters.module });
            }
            if (filters?.action) {
                query.andWhere('permission.action = :action', { action: filters.action });
            }
            if (filters?.status) {
                query.andWhere('permission.status = :status', { status: filters.status });
            }
            else {
                query.andWhere('permission.status = :status', { status: 'active' });
            }
            return query.orderBy('permission.module', 'ASC').addOrderBy('permission.action', 'ASC').getMany();
        }
        async getAllPermissions() {
            return this.permissionRepository.find({
                order: {
                    module: 'ASC',
                    action: 'ASC',
                },
            });
        }
        async getPermissionsByModule(module) {
            return this.permissionRepository.find({
                where: { module: Equal(module), status: Equal('active') },
                order: { action: 'ASC' },
            });
        }
        async seedDefaultPermissions() {
            const defaultPermissions = [
                // Company Management
                { module: 'company', action: 'view', description: 'View company details' },
                { module: 'company', action: 'create', description: 'Create new company' },
                { module: 'company', action: 'edit', description: 'Edit company details' },
                { module: 'company', action: 'configure', description: 'Configure company settings' },
                // Mill Management
                { module: 'mill', action: 'view', description: 'View mill details' },
                { module: 'mill', action: 'create', description: 'Create new mill' },
                { module: 'mill', action: 'edit', description: 'Edit mill details' },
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
            ];
            for (const perm of defaultPermissions) {
                const existing = await this.permissionRepository.findOneBy({
                    module: perm.module,
                    action: perm.action,
                });
                if (!existing) {
                    const permission = this.permissionRepository.create({
                        ...perm,
                        status: 'active',
                    });
                    await this.permissionRepository.save(permission);
                }
            }
        }
    };
    return PermissionService = _classThis;
})();
export { PermissionService };
