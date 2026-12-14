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
import { Controller, Get, Post } from '@nestjs/common';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionEntity } from '../roles/entities/role.entity';
import { PermissionService } from './permission.service';
let PermissionController = (() => {
    let _classDecorators = [Controller('api/v1/permissions')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _instanceExtraInitializers = [];
    let _listPermissions_decorators;
    let _getAllPermissions_decorators;
    let _getPermission_decorators;
    let _getPermissionsByModule_decorators;
    let _seedPermissions_decorators;
    var PermissionController = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _listPermissions_decorators = [Get()];
            _getAllPermissions_decorators = [Get('all')];
            _getPermission_decorators = [Get(':id')];
            _getPermissionsByModule_decorators = [Get('module/:module')];
            _seedPermissions_decorators = [Post('seed')];
            __esDecorate(this, null, _listPermissions_decorators, { kind: "method", name: "listPermissions", static: false, private: false, access: { has: obj => "listPermissions" in obj, get: obj => obj.listPermissions }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getAllPermissions_decorators, { kind: "method", name: "getAllPermissions", static: false, private: false, access: { has: obj => "getAllPermissions" in obj, get: obj => obj.getAllPermissions }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getPermission_decorators, { kind: "method", name: "getPermission", static: false, private: false, access: { has: obj => "getPermission" in obj, get: obj => obj.getPermission }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getPermissionsByModule_decorators, { kind: "method", name: "getPermissionsByModule", static: false, private: false, access: { has: obj => "getPermissionsByModule" in obj, get: obj => obj.getPermissionsByModule }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _seedPermissions_decorators, { kind: "method", name: "seedPermissions", static: false, private: false, access: { has: obj => "seedPermissions" in obj, get: obj => obj.seedPermissions }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            PermissionController = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        permissionService = __runInitializers(this, _instanceExtraInitializers);
        constructor(permissionService) {
            this.permissionService = permissionService;
        }
        async listPermissions(filters) {
            return this.permissionService.listPermissions(filters);
        }
        async getAllPermissions() {
            return this.permissionService.getAllPermissions();
        }
        async getPermission(id) {
            return this.permissionService.getPermissionById(id);
        }
        async getPermissionsByModule(module) {
            return this.permissionService.getPermissionsByModule(module);
        }
        async seedPermissions() {
            await this.permissionService.seedDefaultPermissions();
            return { message: 'Default permissions seeded' };
        }
    };
    return PermissionController = _classThis;
})();
export { PermissionController };
let PermissionModule = (() => {
    let _classDecorators = [Module({
            imports: [TypeOrmModule.forFeature([PermissionEntity])],
            providers: [PermissionService],
            controllers: [PermissionController],
            exports: [PermissionService],
        })];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var PermissionModule = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            PermissionModule = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
    };
    return PermissionModule = _classThis;
})();
export { PermissionModule };
