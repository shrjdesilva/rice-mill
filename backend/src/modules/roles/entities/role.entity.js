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
import { Entity, Column, ManyToOne, JoinColumn, OneToMany, ManyToMany, JoinTable } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { CompanyEntity } from '../company/entities/company.entity';
import { UserEntity } from '../employees/entities/employee.entity';
let PermissionEntity = (() => {
    let _classDecorators = [Entity('permissions')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _module_decorators;
    let _module_initializers = [];
    let _module_extraInitializers = [];
    let _action_decorators;
    let _action_initializers = [];
    let _action_extraInitializers = [];
    let _description_decorators;
    let _description_initializers = [];
    let _description_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    var PermissionEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _module_decorators = [Column({ type: 'varchar', length: 50 })];
            _action_decorators = [Column({ type: 'varchar', length: 50 })];
            _description_decorators = [Column({ type: 'text', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            __esDecorate(null, null, _module_decorators, { kind: "field", name: "module", static: false, private: false, access: { has: obj => "module" in obj, get: obj => obj.module, set: (obj, value) => { obj.module = value; } }, metadata: _metadata }, _module_initializers, _module_extraInitializers);
            __esDecorate(null, null, _action_decorators, { kind: "field", name: "action", static: false, private: false, access: { has: obj => "action" in obj, get: obj => obj.action, set: (obj, value) => { obj.action = value; } }, metadata: _metadata }, _action_initializers, _action_extraInitializers);
            __esDecorate(null, null, _description_decorators, { kind: "field", name: "description", static: false, private: false, access: { has: obj => "description" in obj, get: obj => obj.description, set: (obj, value) => { obj.description = value; } }, metadata: _metadata }, _description_initializers, _description_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            PermissionEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        module = __runInitializers(this, _module_initializers, void 0); // e.g., 'procurement', 'inventory', 'sales'
        action = (__runInitializers(this, _module_extraInitializers), __runInitializers(this, _action_initializers, void 0)); // e.g., 'view', 'create', 'edit', 'delete', 'approve', 'post'
        description = (__runInitializers(this, _action_extraInitializers), __runInitializers(this, _description_initializers, void 0));
        status = (__runInitializers(this, _description_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _status_extraInitializers);
        }
    };
    return PermissionEntity = _classThis;
})();
export { PermissionEntity };
let RoleEntity = (() => {
    let _classDecorators = [Entity('roles')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _description_decorators;
    let _description_initializers = [];
    let _description_extraInitializers = [];
    let _company_id_decorators;
    let _company_id_initializers = [];
    let _company_id_extraInitializers = [];
    let _company_decorators;
    let _company_initializers = [];
    let _company_extraInitializers = [];
    let _is_system_role_decorators;
    let _is_system_role_initializers = [];
    let _is_system_role_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _permissions_decorators;
    let _permissions_initializers = [];
    let _permissions_extraInitializers = [];
    let _user_roles_decorators;
    let _user_roles_initializers = [];
    let _user_roles_extraInitializers = [];
    let _approval_authorities_decorators;
    let _approval_authorities_initializers = [];
    let _approval_authorities_extraInitializers = [];
    var RoleEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _description_decorators = [Column({ type: 'text', nullable: true })];
            _company_id_decorators = [Column({ type: 'uuid' })];
            _company_decorators = [ManyToOne(() => CompanyEntity), JoinColumn({ name: 'company_id' })];
            _is_system_role_decorators = [Column({ type: 'boolean', default: false })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _permissions_decorators = [ManyToMany(() => PermissionEntity, { eager: true }), JoinTable({
                    name: 'role_permissions',
                    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
                    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
                })];
            _user_roles_decorators = [OneToMany(() => UserRoleEntity, (ur) => ur.role)];
            _approval_authorities_decorators = [OneToMany(() => ApprovalAuthorityEntity, (aa) => aa.role)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _description_decorators, { kind: "field", name: "description", static: false, private: false, access: { has: obj => "description" in obj, get: obj => obj.description, set: (obj, value) => { obj.description = value; } }, metadata: _metadata }, _description_initializers, _description_extraInitializers);
            __esDecorate(null, null, _company_id_decorators, { kind: "field", name: "company_id", static: false, private: false, access: { has: obj => "company_id" in obj, get: obj => obj.company_id, set: (obj, value) => { obj.company_id = value; } }, metadata: _metadata }, _company_id_initializers, _company_id_extraInitializers);
            __esDecorate(null, null, _company_decorators, { kind: "field", name: "company", static: false, private: false, access: { has: obj => "company" in obj, get: obj => obj.company, set: (obj, value) => { obj.company = value; } }, metadata: _metadata }, _company_initializers, _company_extraInitializers);
            __esDecorate(null, null, _is_system_role_decorators, { kind: "field", name: "is_system_role", static: false, private: false, access: { has: obj => "is_system_role" in obj, get: obj => obj.is_system_role, set: (obj, value) => { obj.is_system_role = value; } }, metadata: _metadata }, _is_system_role_initializers, _is_system_role_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _permissions_decorators, { kind: "field", name: "permissions", static: false, private: false, access: { has: obj => "permissions" in obj, get: obj => obj.permissions, set: (obj, value) => { obj.permissions = value; } }, metadata: _metadata }, _permissions_initializers, _permissions_extraInitializers);
            __esDecorate(null, null, _user_roles_decorators, { kind: "field", name: "user_roles", static: false, private: false, access: { has: obj => "user_roles" in obj, get: obj => obj.user_roles, set: (obj, value) => { obj.user_roles = value; } }, metadata: _metadata }, _user_roles_initializers, _user_roles_extraInitializers);
            __esDecorate(null, null, _approval_authorities_decorators, { kind: "field", name: "approval_authorities", static: false, private: false, access: { has: obj => "approval_authorities" in obj, get: obj => obj.approval_authorities, set: (obj, value) => { obj.approval_authorities = value; } }, metadata: _metadata }, _approval_authorities_initializers, _approval_authorities_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            RoleEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        description = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _description_initializers, void 0));
        company_id = (__runInitializers(this, _description_extraInitializers), __runInitializers(this, _company_id_initializers, void 0));
        company = (__runInitializers(this, _company_id_extraInitializers), __runInitializers(this, _company_initializers, void 0));
        is_system_role = (__runInitializers(this, _company_extraInitializers), __runInitializers(this, _is_system_role_initializers, void 0)); // System roles like AGM, Accountant cannot be deleted
        status = (__runInitializers(this, _is_system_role_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, inactive, archived
        permissions = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _permissions_initializers, void 0));
        user_roles = (__runInitializers(this, _permissions_extraInitializers), __runInitializers(this, _user_roles_initializers, void 0));
        approval_authorities = (__runInitializers(this, _user_roles_extraInitializers), __runInitializers(this, _approval_authorities_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _approval_authorities_extraInitializers);
        }
    };
    return RoleEntity = _classThis;
})();
export { RoleEntity };
let UserRoleEntity = (() => {
    let _classDecorators = [Entity('user_roles')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _user_id_decorators;
    let _user_id_initializers = [];
    let _user_id_extraInitializers = [];
    let _user_decorators;
    let _user_initializers = [];
    let _user_extraInitializers = [];
    let _role_id_decorators;
    let _role_id_initializers = [];
    let _role_id_extraInitializers = [];
    let _role_decorators;
    let _role_initializers = [];
    let _role_extraInitializers = [];
    let _valid_from_decorators;
    let _valid_from_initializers = [];
    let _valid_from_extraInitializers = [];
    let _valid_until_decorators;
    let _valid_until_initializers = [];
    let _valid_until_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _delegated_by_decorators;
    let _delegated_by_initializers = [];
    let _delegated_by_extraInitializers = [];
    let _delegation_reason_decorators;
    let _delegation_reason_initializers = [];
    let _delegation_reason_extraInitializers = [];
    var UserRoleEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _user_id_decorators = [Column({ type: 'uuid' })];
            _user_decorators = [ManyToOne(() => UserEntity, (user) => user.user_roles), JoinColumn({ name: 'user_id' })];
            _role_id_decorators = [Column({ type: 'uuid' })];
            _role_decorators = [ManyToOne(() => RoleEntity, (role) => role.user_roles), JoinColumn({ name: 'role_id' })];
            _valid_from_decorators = [Column({ type: 'timestamp', nullable: true })];
            _valid_until_decorators = [Column({ type: 'timestamp', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _delegated_by_decorators = [Column({ type: 'uuid', nullable: true })];
            _delegation_reason_decorators = [Column({ type: 'text', nullable: true })];
            __esDecorate(null, null, _user_id_decorators, { kind: "field", name: "user_id", static: false, private: false, access: { has: obj => "user_id" in obj, get: obj => obj.user_id, set: (obj, value) => { obj.user_id = value; } }, metadata: _metadata }, _user_id_initializers, _user_id_extraInitializers);
            __esDecorate(null, null, _user_decorators, { kind: "field", name: "user", static: false, private: false, access: { has: obj => "user" in obj, get: obj => obj.user, set: (obj, value) => { obj.user = value; } }, metadata: _metadata }, _user_initializers, _user_extraInitializers);
            __esDecorate(null, null, _role_id_decorators, { kind: "field", name: "role_id", static: false, private: false, access: { has: obj => "role_id" in obj, get: obj => obj.role_id, set: (obj, value) => { obj.role_id = value; } }, metadata: _metadata }, _role_id_initializers, _role_id_extraInitializers);
            __esDecorate(null, null, _role_decorators, { kind: "field", name: "role", static: false, private: false, access: { has: obj => "role" in obj, get: obj => obj.role, set: (obj, value) => { obj.role = value; } }, metadata: _metadata }, _role_initializers, _role_extraInitializers);
            __esDecorate(null, null, _valid_from_decorators, { kind: "field", name: "valid_from", static: false, private: false, access: { has: obj => "valid_from" in obj, get: obj => obj.valid_from, set: (obj, value) => { obj.valid_from = value; } }, metadata: _metadata }, _valid_from_initializers, _valid_from_extraInitializers);
            __esDecorate(null, null, _valid_until_decorators, { kind: "field", name: "valid_until", static: false, private: false, access: { has: obj => "valid_until" in obj, get: obj => obj.valid_until, set: (obj, value) => { obj.valid_until = value; } }, metadata: _metadata }, _valid_until_initializers, _valid_until_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _delegated_by_decorators, { kind: "field", name: "delegated_by", static: false, private: false, access: { has: obj => "delegated_by" in obj, get: obj => obj.delegated_by, set: (obj, value) => { obj.delegated_by = value; } }, metadata: _metadata }, _delegated_by_initializers, _delegated_by_extraInitializers);
            __esDecorate(null, null, _delegation_reason_decorators, { kind: "field", name: "delegation_reason", static: false, private: false, access: { has: obj => "delegation_reason" in obj, get: obj => obj.delegation_reason, set: (obj, value) => { obj.delegation_reason = value; } }, metadata: _metadata }, _delegation_reason_initializers, _delegation_reason_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            UserRoleEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        user_id = __runInitializers(this, _user_id_initializers, void 0);
        user = (__runInitializers(this, _user_id_extraInitializers), __runInitializers(this, _user_initializers, void 0));
        role_id = (__runInitializers(this, _user_extraInitializers), __runInitializers(this, _role_id_initializers, void 0));
        role = (__runInitializers(this, _role_id_extraInitializers), __runInitializers(this, _role_initializers, void 0));
        valid_from = (__runInitializers(this, _role_extraInitializers), __runInitializers(this, _valid_from_initializers, void 0));
        valid_until = (__runInitializers(this, _valid_from_extraInitializers), __runInitializers(this, _valid_until_initializers, void 0));
        status = (__runInitializers(this, _valid_until_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, temporary_delegated, expired
        delegated_by = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _delegated_by_initializers, void 0)); // User who delegated this role
        delegation_reason = (__runInitializers(this, _delegated_by_extraInitializers), __runInitializers(this, _delegation_reason_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _delegation_reason_extraInitializers);
        }
    };
    return UserRoleEntity = _classThis;
})();
export { UserRoleEntity };
let ApprovalAuthorityEntity = (() => {
    let _classDecorators = [Entity('approval_authorities')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _role_id_decorators;
    let _role_id_initializers = [];
    let _role_id_extraInitializers = [];
    let _role_decorators;
    let _role_initializers = [];
    let _role_extraInitializers = [];
    let _approval_type_decorators;
    let _approval_type_initializers = [];
    let _approval_type_extraInitializers = [];
    let _scope_type_decorators;
    let _scope_type_initializers = [];
    let _scope_type_extraInitializers = [];
    let _scope_id_decorators;
    let _scope_id_initializers = [];
    let _scope_id_extraInitializers = [];
    let _amount_limit_decorators;
    let _amount_limit_initializers = [];
    let _amount_limit_extraInitializers = [];
    let _quantity_limit_decorators;
    let _quantity_limit_initializers = [];
    let _quantity_limit_extraInitializers = [];
    let _can_delegate_decorators;
    let _can_delegate_initializers = [];
    let _can_delegate_extraInitializers = [];
    let _requires_mfa_decorators;
    let _requires_mfa_initializers = [];
    let _requires_mfa_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    var ApprovalAuthorityEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _role_id_decorators = [Column({ type: 'uuid' })];
            _role_decorators = [ManyToOne(() => RoleEntity, (role) => role.approval_authorities), JoinColumn({ name: 'role_id' })];
            _approval_type_decorators = [Column({ type: 'varchar', length: 50 })];
            _scope_type_decorators = [Column({ type: 'varchar', length: 50 })];
            _scope_id_decorators = [Column({ type: 'uuid', nullable: true })];
            _amount_limit_decorators = [Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })];
            _quantity_limit_decorators = [Column({ type: 'integer', nullable: true })];
            _can_delegate_decorators = [Column({ type: 'boolean', default: true })];
            _requires_mfa_decorators = [Column({ type: 'boolean', default: false })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            __esDecorate(null, null, _role_id_decorators, { kind: "field", name: "role_id", static: false, private: false, access: { has: obj => "role_id" in obj, get: obj => obj.role_id, set: (obj, value) => { obj.role_id = value; } }, metadata: _metadata }, _role_id_initializers, _role_id_extraInitializers);
            __esDecorate(null, null, _role_decorators, { kind: "field", name: "role", static: false, private: false, access: { has: obj => "role" in obj, get: obj => obj.role, set: (obj, value) => { obj.role = value; } }, metadata: _metadata }, _role_initializers, _role_extraInitializers);
            __esDecorate(null, null, _approval_type_decorators, { kind: "field", name: "approval_type", static: false, private: false, access: { has: obj => "approval_type" in obj, get: obj => obj.approval_type, set: (obj, value) => { obj.approval_type = value; } }, metadata: _metadata }, _approval_type_initializers, _approval_type_extraInitializers);
            __esDecorate(null, null, _scope_type_decorators, { kind: "field", name: "scope_type", static: false, private: false, access: { has: obj => "scope_type" in obj, get: obj => obj.scope_type, set: (obj, value) => { obj.scope_type = value; } }, metadata: _metadata }, _scope_type_initializers, _scope_type_extraInitializers);
            __esDecorate(null, null, _scope_id_decorators, { kind: "field", name: "scope_id", static: false, private: false, access: { has: obj => "scope_id" in obj, get: obj => obj.scope_id, set: (obj, value) => { obj.scope_id = value; } }, metadata: _metadata }, _scope_id_initializers, _scope_id_extraInitializers);
            __esDecorate(null, null, _amount_limit_decorators, { kind: "field", name: "amount_limit", static: false, private: false, access: { has: obj => "amount_limit" in obj, get: obj => obj.amount_limit, set: (obj, value) => { obj.amount_limit = value; } }, metadata: _metadata }, _amount_limit_initializers, _amount_limit_extraInitializers);
            __esDecorate(null, null, _quantity_limit_decorators, { kind: "field", name: "quantity_limit", static: false, private: false, access: { has: obj => "quantity_limit" in obj, get: obj => obj.quantity_limit, set: (obj, value) => { obj.quantity_limit = value; } }, metadata: _metadata }, _quantity_limit_initializers, _quantity_limit_extraInitializers);
            __esDecorate(null, null, _can_delegate_decorators, { kind: "field", name: "can_delegate", static: false, private: false, access: { has: obj => "can_delegate" in obj, get: obj => obj.can_delegate, set: (obj, value) => { obj.can_delegate = value; } }, metadata: _metadata }, _can_delegate_initializers, _can_delegate_extraInitializers);
            __esDecorate(null, null, _requires_mfa_decorators, { kind: "field", name: "requires_mfa", static: false, private: false, access: { has: obj => "requires_mfa" in obj, get: obj => obj.requires_mfa, set: (obj, value) => { obj.requires_mfa = value; } }, metadata: _metadata }, _requires_mfa_initializers, _requires_mfa_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            ApprovalAuthorityEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        role_id = __runInitializers(this, _role_id_initializers, void 0);
        role = (__runInitializers(this, _role_id_extraInitializers), __runInitializers(this, _role_initializers, void 0));
        approval_type = (__runInitializers(this, _role_extraInitializers), __runInitializers(this, _approval_type_initializers, void 0)); // e.g., 'credit_exception', 'purchase_order', 'stock_adjustment'
        scope_type = (__runInitializers(this, _approval_type_extraInitializers), __runInitializers(this, _scope_type_initializers, void 0)); // 'global', 'company', 'mill', 'territory'
        scope_id = (__runInitializers(this, _scope_type_extraInitializers), __runInitializers(this, _scope_id_initializers, void 0)); // company_id, mill_id, territory_id if scope_type is specific
        amount_limit = (__runInitializers(this, _scope_id_extraInitializers), __runInitializers(this, _amount_limit_initializers, void 0)); // Maximum approval amount
        quantity_limit = (__runInitializers(this, _amount_limit_extraInitializers), __runInitializers(this, _quantity_limit_initializers, void 0)); // Maximum quantity in units
        can_delegate = (__runInitializers(this, _quantity_limit_extraInitializers), __runInitializers(this, _can_delegate_initializers, void 0));
        requires_mfa = (__runInitializers(this, _can_delegate_extraInitializers), __runInitializers(this, _requires_mfa_initializers, void 0)); // Additional security for high-risk approvals
        status = (__runInitializers(this, _requires_mfa_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _status_extraInitializers);
        }
    };
    return ApprovalAuthorityEntity = _classThis;
})();
export { ApprovalAuthorityEntity };
