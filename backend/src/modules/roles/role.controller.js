var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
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
import { Controller, Get, Post, Put } from '@nestjs/common';
let RoleController = (() => {
    let _classDecorators = [Controller('api/v1/roles')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _instanceExtraInitializers = [];
    let _createRole_decorators;
    let _getRole_decorators;
    let _getRolesByCompany_decorators;
    let _updateRole_decorators;
    let _deactivateRole_decorators;
    let _assignRoleToUser_decorators;
    let _delegateRole_decorators;
    let _revokeDelegation_decorators;
    let _getUserRoles_decorators;
    let _createApprovalAuthority_decorators;
    let _getApprovalAuthorities_decorators;
    let _checkApprovalAuthority_decorators;
    var RoleController = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _createRole_decorators = [Post()];
            _getRole_decorators = [Get(':id')];
            _getRolesByCompany_decorators = [Get('company/:companyId')];
            _updateRole_decorators = [Put(':id')];
            _deactivateRole_decorators = [Post(':id/deactivate')];
            _assignRoleToUser_decorators = [Post('assign-to-user')];
            _delegateRole_decorators = [Post('delegate')];
            _revokeDelegation_decorators = [Post('revoke-delegation/:userRoleId')];
            _getUserRoles_decorators = [Get('user/:userId/roles')];
            _createApprovalAuthority_decorators = [Post('approval-authority')];
            _getApprovalAuthorities_decorators = [Get('approval-authority/:roleId')];
            _checkApprovalAuthority_decorators = [Post('check-approval')];
            __esDecorate(this, null, _createRole_decorators, { kind: "method", name: "createRole", static: false, private: false, access: { has: obj => "createRole" in obj, get: obj => obj.createRole }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getRole_decorators, { kind: "method", name: "getRole", static: false, private: false, access: { has: obj => "getRole" in obj, get: obj => obj.getRole }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getRolesByCompany_decorators, { kind: "method", name: "getRolesByCompany", static: false, private: false, access: { has: obj => "getRolesByCompany" in obj, get: obj => obj.getRolesByCompany }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _updateRole_decorators, { kind: "method", name: "updateRole", static: false, private: false, access: { has: obj => "updateRole" in obj, get: obj => obj.updateRole }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _deactivateRole_decorators, { kind: "method", name: "deactivateRole", static: false, private: false, access: { has: obj => "deactivateRole" in obj, get: obj => obj.deactivateRole }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _assignRoleToUser_decorators, { kind: "method", name: "assignRoleToUser", static: false, private: false, access: { has: obj => "assignRoleToUser" in obj, get: obj => obj.assignRoleToUser }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _delegateRole_decorators, { kind: "method", name: "delegateRole", static: false, private: false, access: { has: obj => "delegateRole" in obj, get: obj => obj.delegateRole }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _revokeDelegation_decorators, { kind: "method", name: "revokeDelegation", static: false, private: false, access: { has: obj => "revokeDelegation" in obj, get: obj => obj.revokeDelegation }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getUserRoles_decorators, { kind: "method", name: "getUserRoles", static: false, private: false, access: { has: obj => "getUserRoles" in obj, get: obj => obj.getUserRoles }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _createApprovalAuthority_decorators, { kind: "method", name: "createApprovalAuthority", static: false, private: false, access: { has: obj => "createApprovalAuthority" in obj, get: obj => obj.createApprovalAuthority }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getApprovalAuthorities_decorators, { kind: "method", name: "getApprovalAuthorities", static: false, private: false, access: { has: obj => "getApprovalAuthorities" in obj, get: obj => obj.getApprovalAuthorities }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _checkApprovalAuthority_decorators, { kind: "method", name: "checkApprovalAuthority", static: false, private: false, access: { has: obj => "checkApprovalAuthority" in obj, get: obj => obj.checkApprovalAuthority }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            RoleController = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        roleService = __runInitializers(this, _instanceExtraInitializers);
        constructor(roleService) {
            this.roleService = roleService;
        }
        async createRole(createRoleDto) {
            return this.roleService.createRole(createRoleDto);
        }
        async getRole(id) {
            return this.roleService.getRoleById(id);
        }
        async getRolesByCompany(companyId) {
            return this.roleService.getRolesByCompany(companyId);
        }
        async updateRole(id, updateRoleDto) {
            return this.roleService.updateRole(id, updateRoleDto);
        }
        async deactivateRole(id) {
            return this.roleService.deactivateRole(id);
        }
        // User role assignment
        async assignRoleToUser(assignRoleToUserDto) {
            return this.roleService.assignRoleToUser(assignRoleToUserDto);
        }
        async delegateRole(delegateRoleDto) {
            return this.roleService.delegateRole(delegateRoleDto);
        }
        async revokeDelegation(userRoleId) {
            await this.roleService.revokeDelegatedRole(userRoleId);
            return { message: 'Role delegation revoked' };
        }
        async getUserRoles(userId) {
            return this.roleService.getUserRoles(userId);
        }
        // Approval Authority
        async createApprovalAuthority(createApprovalAuthorityDto) {
            return this.roleService.createApprovalAuthority(createApprovalAuthorityDto);
        }
        async getApprovalAuthorities(roleId) {
            return this.roleService.getApprovalAuthoritiesByRole(roleId);
        }
        async checkApprovalAuthority(body) {
            const canApprove = await this.roleService.canApprove(body.user_id, body.approval_type, body.scope_id, body.amount);
            return { can_approve: canApprove };
        }
    };
    return RoleController = _classThis;
})();
export { RoleController };
