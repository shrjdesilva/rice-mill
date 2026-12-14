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
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { Equal } from 'typeorm';
let CompanyService = (() => {
    let _classDecorators = [Injectable()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var CompanyService = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            CompanyService = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        companyRepository;
        millRepository;
        branchRepository;
        warehouseRepository;
        constructor(companyRepository, millRepository, branchRepository, warehouseRepository) {
            this.companyRepository = companyRepository;
            this.millRepository = millRepository;
            this.branchRepository = branchRepository;
            this.warehouseRepository = warehouseRepository;
        }
        async createCompany(createCompanyDto) {
            const existing = await this.companyRepository.findOneBy({
                name: createCompanyDto.name,
            });
            if (existing) {
                throw new ConflictException('Company with this name already exists');
            }
            const company = this.companyRepository.create(createCompanyDto);
            return this.companyRepository.save(company);
        }
        async getCompanyById(id) {
            const company = await this.companyRepository.findOne({
                where: { id: Equal(id) },
                relations: ['mills'],
            });
            if (!company) {
                throw new NotFoundException(`Company with ID ${id} not found`);
            }
            return company;
        }
        async listCompanies() {
            return this.companyRepository.find({
                relations: ['mills'],
            });
        }
        async updateCompany(id, updateCompanyDto) {
            const company = await this.getCompanyById(id);
            if (updateCompanyDto.name && updateCompanyDto.name !== company.name) {
                const existing = await this.companyRepository.findOneBy({
                    name: updateCompanyDto.name,
                });
                if (existing) {
                    throw new ConflictException('Another company with this name already exists');
                }
            }
            Object.assign(company, updateCompanyDto);
            return this.companyRepository.save(company);
        }
        // Mill operations
        async createMill(createMillDto) {
            const company = await this.getCompanyById(createMillDto.company_id);
            const mill = this.millRepository.create({
                ...createMillDto,
                company,
            });
            return this.millRepository.save(mill);
        }
        async getMillById(id) {
            const mill = await this.millRepository.findOne({
                where: { id: Equal(id) },
                relations: ['company', 'branches'],
            });
            if (!mill) {
                throw new NotFoundException(`Mill with ID ${id} not found`);
            }
            return mill;
        }
        async getMillsByCompany(companyId) {
            return this.millRepository.find({
                where: { company_id: Equal(companyId) },
                relations: ['branches'],
            });
        }
        // Branch operations
        async createBranch(createBranchDto) {
            const mill = await this.getMillById(createBranchDto.mill_id);
            const branch = this.branchRepository.create({
                ...createBranchDto,
                mill,
            });
            return this.branchRepository.save(branch);
        }
        async getBranchById(id) {
            const branch = await this.branchRepository.findOne({
                where: { id: Equal(id) },
                relations: ['mill', 'warehouses'],
            });
            if (!branch) {
                throw new NotFoundException(`Branch with ID ${id} not found`);
            }
            return branch;
        }
        // Warehouse operations
        async createWarehouse(createWarehouseDto) {
            const branch = await this.getBranchById(createWarehouseDto.branch_id);
            const warehouse = this.warehouseRepository.create({
                ...createWarehouseDto,
                branch,
            });
            return this.warehouseRepository.save(warehouse);
        }
        async getWarehouseById(id) {
            const warehouse = await this.warehouseRepository.findOne({
                where: { id: Equal(id) },
                relations: ['branch'],
            });
            if (!warehouse) {
                throw new NotFoundException(`Warehouse with ID ${id} not found`);
            }
            return warehouse;
        }
        async getWarehousesByBranch(branchId) {
            return this.warehouseRepository.find({
                where: { branch_id: Equal(branchId) },
            });
        }
    };
    return CompanyService = _classThis;
})();
export { CompanyService };
