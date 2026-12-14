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
let CompanyController = (() => {
    let _classDecorators = [Controller('api/v1/company')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _instanceExtraInitializers = [];
    let _createCompany_decorators;
    let _listCompanies_decorators;
    let _getCompany_decorators;
    let _updateCompany_decorators;
    let _createMill_decorators;
    let _getMill_decorators;
    let _getMillsByCompany_decorators;
    let _createBranch_decorators;
    let _getBranch_decorators;
    let _createWarehouse_decorators;
    let _getWarehouse_decorators;
    let _getWarehousesByBranch_decorators;
    var CompanyController = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _createCompany_decorators = [Post('companies')];
            _listCompanies_decorators = [Get('companies')];
            _getCompany_decorators = [Get('companies/:id')];
            _updateCompany_decorators = [Put('companies/:id')];
            _createMill_decorators = [Post('mills')];
            _getMill_decorators = [Get('mills/:id')];
            _getMillsByCompany_decorators = [Get('companies/:companyId/mills')];
            _createBranch_decorators = [Post('branches')];
            _getBranch_decorators = [Get('branches/:id')];
            _createWarehouse_decorators = [Post('warehouses')];
            _getWarehouse_decorators = [Get('warehouses/:id')];
            _getWarehousesByBranch_decorators = [Get('branches/:branchId/warehouses')];
            __esDecorate(this, null, _createCompany_decorators, { kind: "method", name: "createCompany", static: false, private: false, access: { has: obj => "createCompany" in obj, get: obj => obj.createCompany }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _listCompanies_decorators, { kind: "method", name: "listCompanies", static: false, private: false, access: { has: obj => "listCompanies" in obj, get: obj => obj.listCompanies }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getCompany_decorators, { kind: "method", name: "getCompany", static: false, private: false, access: { has: obj => "getCompany" in obj, get: obj => obj.getCompany }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _updateCompany_decorators, { kind: "method", name: "updateCompany", static: false, private: false, access: { has: obj => "updateCompany" in obj, get: obj => obj.updateCompany }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _createMill_decorators, { kind: "method", name: "createMill", static: false, private: false, access: { has: obj => "createMill" in obj, get: obj => obj.createMill }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getMill_decorators, { kind: "method", name: "getMill", static: false, private: false, access: { has: obj => "getMill" in obj, get: obj => obj.getMill }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getMillsByCompany_decorators, { kind: "method", name: "getMillsByCompany", static: false, private: false, access: { has: obj => "getMillsByCompany" in obj, get: obj => obj.getMillsByCompany }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _createBranch_decorators, { kind: "method", name: "createBranch", static: false, private: false, access: { has: obj => "createBranch" in obj, get: obj => obj.createBranch }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getBranch_decorators, { kind: "method", name: "getBranch", static: false, private: false, access: { has: obj => "getBranch" in obj, get: obj => obj.getBranch }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _createWarehouse_decorators, { kind: "method", name: "createWarehouse", static: false, private: false, access: { has: obj => "createWarehouse" in obj, get: obj => obj.createWarehouse }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getWarehouse_decorators, { kind: "method", name: "getWarehouse", static: false, private: false, access: { has: obj => "getWarehouse" in obj, get: obj => obj.getWarehouse }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getWarehousesByBranch_decorators, { kind: "method", name: "getWarehousesByBranch", static: false, private: false, access: { has: obj => "getWarehousesByBranch" in obj, get: obj => obj.getWarehousesByBranch }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            CompanyController = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        companyService = __runInitializers(this, _instanceExtraInitializers);
        constructor(companyService) {
            this.companyService = companyService;
        }
        async createCompany(createCompanyDto) {
            return this.companyService.createCompany(createCompanyDto);
        }
        async listCompanies() {
            return this.companyService.listCompanies();
        }
        async getCompany(id) {
            return this.companyService.getCompanyById(id);
        }
        async updateCompany(id, updateCompanyDto) {
            return this.companyService.updateCompany(id, updateCompanyDto);
        }
        // Mill endpoints
        async createMill(createMillDto) {
            return this.companyService.createMill(createMillDto);
        }
        async getMill(id) {
            return this.companyService.getMillById(id);
        }
        async getMillsByCompany(companyId) {
            return this.companyService.getMillsByCompany(companyId);
        }
        // Branch endpoints
        async createBranch(createBranchDto) {
            return this.companyService.createBranch(createBranchDto);
        }
        async getBranch(id) {
            return this.companyService.getBranchById(id);
        }
        // Warehouse endpoints
        async createWarehouse(createWarehouseDto) {
            return this.companyService.createWarehouse(createWarehouseDto);
        }
        async getWarehouse(id) {
            return this.companyService.getWarehouseById(id);
        }
        async getWarehousesByBranch(branchId) {
            return this.companyService.getWarehousesByBranch(branchId);
        }
    };
    return CompanyController = _classThis;
})();
export { CompanyController };
