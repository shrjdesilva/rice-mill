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
import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
let CompanyEntity = (() => {
    let _classDecorators = [Entity('companies')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _registration_number_decorators;
    let _registration_number_initializers = [];
    let _registration_number_extraInitializers = [];
    let _address_decorators;
    let _address_initializers = [];
    let _address_extraInitializers = [];
    let _phone_decorators;
    let _phone_initializers = [];
    let _phone_extraInitializers = [];
    let _email_decorators;
    let _email_initializers = [];
    let _email_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _currency_decorators;
    let _currency_initializers = [];
    let _currency_extraInitializers = [];
    let _timezone_decorators;
    let _timezone_initializers = [];
    let _timezone_extraInitializers = [];
    let _mills_decorators;
    let _mills_initializers = [];
    let _mills_extraInitializers = [];
    var CompanyEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255, unique: true })];
            _registration_number_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _address_decorators = [Column({ type: 'text', nullable: true })];
            _phone_decorators = [Column({ type: 'varchar', length: 20, nullable: true })];
            _email_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _currency_decorators = [Column({ type: 'varchar', length: 10, default: 'LKR' })];
            _timezone_decorators = [Column({ type: 'varchar', length: 50, default: 'Asia/Colombo' })];
            _mills_decorators = [OneToMany(() => MillEntity, (mill) => mill.company)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _registration_number_decorators, { kind: "field", name: "registration_number", static: false, private: false, access: { has: obj => "registration_number" in obj, get: obj => obj.registration_number, set: (obj, value) => { obj.registration_number = value; } }, metadata: _metadata }, _registration_number_initializers, _registration_number_extraInitializers);
            __esDecorate(null, null, _address_decorators, { kind: "field", name: "address", static: false, private: false, access: { has: obj => "address" in obj, get: obj => obj.address, set: (obj, value) => { obj.address = value; } }, metadata: _metadata }, _address_initializers, _address_extraInitializers);
            __esDecorate(null, null, _phone_decorators, { kind: "field", name: "phone", static: false, private: false, access: { has: obj => "phone" in obj, get: obj => obj.phone, set: (obj, value) => { obj.phone = value; } }, metadata: _metadata }, _phone_initializers, _phone_extraInitializers);
            __esDecorate(null, null, _email_decorators, { kind: "field", name: "email", static: false, private: false, access: { has: obj => "email" in obj, get: obj => obj.email, set: (obj, value) => { obj.email = value; } }, metadata: _metadata }, _email_initializers, _email_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _currency_decorators, { kind: "field", name: "currency", static: false, private: false, access: { has: obj => "currency" in obj, get: obj => obj.currency, set: (obj, value) => { obj.currency = value; } }, metadata: _metadata }, _currency_initializers, _currency_extraInitializers);
            __esDecorate(null, null, _timezone_decorators, { kind: "field", name: "timezone", static: false, private: false, access: { has: obj => "timezone" in obj, get: obj => obj.timezone, set: (obj, value) => { obj.timezone = value; } }, metadata: _metadata }, _timezone_initializers, _timezone_extraInitializers);
            __esDecorate(null, null, _mills_decorators, { kind: "field", name: "mills", static: false, private: false, access: { has: obj => "mills" in obj, get: obj => obj.mills, set: (obj, value) => { obj.mills = value; } }, metadata: _metadata }, _mills_initializers, _mills_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            CompanyEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        registration_number = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _registration_number_initializers, void 0));
        address = (__runInitializers(this, _registration_number_extraInitializers), __runInitializers(this, _address_initializers, void 0));
        phone = (__runInitializers(this, _address_extraInitializers), __runInitializers(this, _phone_initializers, void 0));
        email = (__runInitializers(this, _phone_extraInitializers), __runInitializers(this, _email_initializers, void 0));
        status = (__runInitializers(this, _email_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, inactive, suspended
        currency = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _currency_initializers, void 0)); // Sri Lankan Rupee
        timezone = (__runInitializers(this, _currency_extraInitializers), __runInitializers(this, _timezone_initializers, void 0));
        mills = (__runInitializers(this, _timezone_extraInitializers), __runInitializers(this, _mills_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _mills_extraInitializers);
        }
    };
    return CompanyEntity = _classThis;
})();
export { CompanyEntity };
let MillEntity = (() => {
    let _classDecorators = [Entity('mills')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _company_id_decorators;
    let _company_id_initializers = [];
    let _company_id_extraInitializers = [];
    let _company_decorators;
    let _company_initializers = [];
    let _company_extraInitializers = [];
    let _address_decorators;
    let _address_initializers = [];
    let _address_extraInitializers = [];
    let _phone_decorators;
    let _phone_initializers = [];
    let _phone_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _gps_latitude_decorators;
    let _gps_latitude_initializers = [];
    let _gps_latitude_extraInitializers = [];
    let _gps_longitude_decorators;
    let _gps_longitude_initializers = [];
    let _gps_longitude_extraInitializers = [];
    let _branches_decorators;
    let _branches_initializers = [];
    let _branches_extraInitializers = [];
    var MillEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _company_id_decorators = [Column({ type: 'uuid' })];
            _company_decorators = [ManyToOne(() => CompanyEntity, (company) => company.mills), JoinColumn({ name: 'company_id' })];
            _address_decorators = [Column({ type: 'text', nullable: true })];
            _phone_decorators = [Column({ type: 'varchar', length: 20, nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _gps_latitude_decorators = [Column({ type: 'float', nullable: true })];
            _gps_longitude_decorators = [Column({ type: 'float', nullable: true })];
            _branches_decorators = [OneToMany(() => BranchEntity, (branch) => branch.mill)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _company_id_decorators, { kind: "field", name: "company_id", static: false, private: false, access: { has: obj => "company_id" in obj, get: obj => obj.company_id, set: (obj, value) => { obj.company_id = value; } }, metadata: _metadata }, _company_id_initializers, _company_id_extraInitializers);
            __esDecorate(null, null, _company_decorators, { kind: "field", name: "company", static: false, private: false, access: { has: obj => "company" in obj, get: obj => obj.company, set: (obj, value) => { obj.company = value; } }, metadata: _metadata }, _company_initializers, _company_extraInitializers);
            __esDecorate(null, null, _address_decorators, { kind: "field", name: "address", static: false, private: false, access: { has: obj => "address" in obj, get: obj => obj.address, set: (obj, value) => { obj.address = value; } }, metadata: _metadata }, _address_initializers, _address_extraInitializers);
            __esDecorate(null, null, _phone_decorators, { kind: "field", name: "phone", static: false, private: false, access: { has: obj => "phone" in obj, get: obj => obj.phone, set: (obj, value) => { obj.phone = value; } }, metadata: _metadata }, _phone_initializers, _phone_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _gps_latitude_decorators, { kind: "field", name: "gps_latitude", static: false, private: false, access: { has: obj => "gps_latitude" in obj, get: obj => obj.gps_latitude, set: (obj, value) => { obj.gps_latitude = value; } }, metadata: _metadata }, _gps_latitude_initializers, _gps_latitude_extraInitializers);
            __esDecorate(null, null, _gps_longitude_decorators, { kind: "field", name: "gps_longitude", static: false, private: false, access: { has: obj => "gps_longitude" in obj, get: obj => obj.gps_longitude, set: (obj, value) => { obj.gps_longitude = value; } }, metadata: _metadata }, _gps_longitude_initializers, _gps_longitude_extraInitializers);
            __esDecorate(null, null, _branches_decorators, { kind: "field", name: "branches", static: false, private: false, access: { has: obj => "branches" in obj, get: obj => obj.branches, set: (obj, value) => { obj.branches = value; } }, metadata: _metadata }, _branches_initializers, _branches_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            MillEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        company_id = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _company_id_initializers, void 0));
        company = (__runInitializers(this, _company_id_extraInitializers), __runInitializers(this, _company_initializers, void 0));
        address = (__runInitializers(this, _company_extraInitializers), __runInitializers(this, _address_initializers, void 0));
        phone = (__runInitializers(this, _address_extraInitializers), __runInitializers(this, _phone_initializers, void 0));
        status = (__runInitializers(this, _phone_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, inactive, suspended
        gps_latitude = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _gps_latitude_initializers, void 0));
        gps_longitude = (__runInitializers(this, _gps_latitude_extraInitializers), __runInitializers(this, _gps_longitude_initializers, void 0));
        branches = (__runInitializers(this, _gps_longitude_extraInitializers), __runInitializers(this, _branches_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _branches_extraInitializers);
        }
    };
    return MillEntity = _classThis;
})();
export { MillEntity };
let BranchEntity = (() => {
    let _classDecorators = [Entity('branches')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _mill_id_decorators;
    let _mill_id_initializers = [];
    let _mill_id_extraInitializers = [];
    let _mill_decorators;
    let _mill_initializers = [];
    let _mill_extraInitializers = [];
    let _address_decorators;
    let _address_initializers = [];
    let _address_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _warehouses_decorators;
    let _warehouses_initializers = [];
    let _warehouses_extraInitializers = [];
    var BranchEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _mill_id_decorators = [Column({ type: 'uuid' })];
            _mill_decorators = [ManyToOne(() => MillEntity, (mill) => mill.branches), JoinColumn({ name: 'mill_id' })];
            _address_decorators = [Column({ type: 'text', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _warehouses_decorators = [OneToMany(() => WarehouseEntity, (warehouse) => warehouse.branch)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _mill_id_decorators, { kind: "field", name: "mill_id", static: false, private: false, access: { has: obj => "mill_id" in obj, get: obj => obj.mill_id, set: (obj, value) => { obj.mill_id = value; } }, metadata: _metadata }, _mill_id_initializers, _mill_id_extraInitializers);
            __esDecorate(null, null, _mill_decorators, { kind: "field", name: "mill", static: false, private: false, access: { has: obj => "mill" in obj, get: obj => obj.mill, set: (obj, value) => { obj.mill = value; } }, metadata: _metadata }, _mill_initializers, _mill_extraInitializers);
            __esDecorate(null, null, _address_decorators, { kind: "field", name: "address", static: false, private: false, access: { has: obj => "address" in obj, get: obj => obj.address, set: (obj, value) => { obj.address = value; } }, metadata: _metadata }, _address_initializers, _address_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _warehouses_decorators, { kind: "field", name: "warehouses", static: false, private: false, access: { has: obj => "warehouses" in obj, get: obj => obj.warehouses, set: (obj, value) => { obj.warehouses = value; } }, metadata: _metadata }, _warehouses_initializers, _warehouses_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            BranchEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        mill_id = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _mill_id_initializers, void 0));
        mill = (__runInitializers(this, _mill_id_extraInitializers), __runInitializers(this, _mill_initializers, void 0));
        address = (__runInitializers(this, _mill_extraInitializers), __runInitializers(this, _address_initializers, void 0));
        status = (__runInitializers(this, _address_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        warehouses = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _warehouses_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _warehouses_extraInitializers);
        }
    };
    return BranchEntity = _classThis;
})();
export { BranchEntity };
let WarehouseEntity = (() => {
    let _classDecorators = [Entity('warehouses')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _warehouse_type_decorators;
    let _warehouse_type_initializers = [];
    let _warehouse_type_extraInitializers = [];
    let _branch_id_decorators;
    let _branch_id_initializers = [];
    let _branch_id_extraInitializers = [];
    let _branch_decorators;
    let _branch_initializers = [];
    let _branch_extraInitializers = [];
    let _address_decorators;
    let _address_initializers = [];
    let _address_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _capacity_kg_decorators;
    let _capacity_kg_initializers = [];
    let _capacity_kg_extraInitializers = [];
    var WarehouseEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _warehouse_type_decorators = [Column({ type: 'varchar', length: 50 })];
            _branch_id_decorators = [Column({ type: 'uuid' })];
            _branch_decorators = [ManyToOne(() => BranchEntity, (branch) => branch.warehouses), JoinColumn({ name: 'branch_id' })];
            _address_decorators = [Column({ type: 'text', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _capacity_kg_decorators = [Column({ type: 'float', nullable: true })];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _warehouse_type_decorators, { kind: "field", name: "warehouse_type", static: false, private: false, access: { has: obj => "warehouse_type" in obj, get: obj => obj.warehouse_type, set: (obj, value) => { obj.warehouse_type = value; } }, metadata: _metadata }, _warehouse_type_initializers, _warehouse_type_extraInitializers);
            __esDecorate(null, null, _branch_id_decorators, { kind: "field", name: "branch_id", static: false, private: false, access: { has: obj => "branch_id" in obj, get: obj => obj.branch_id, set: (obj, value) => { obj.branch_id = value; } }, metadata: _metadata }, _branch_id_initializers, _branch_id_extraInitializers);
            __esDecorate(null, null, _branch_decorators, { kind: "field", name: "branch", static: false, private: false, access: { has: obj => "branch" in obj, get: obj => obj.branch, set: (obj, value) => { obj.branch = value; } }, metadata: _metadata }, _branch_initializers, _branch_extraInitializers);
            __esDecorate(null, null, _address_decorators, { kind: "field", name: "address", static: false, private: false, access: { has: obj => "address" in obj, get: obj => obj.address, set: (obj, value) => { obj.address = value; } }, metadata: _metadata }, _address_initializers, _address_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _capacity_kg_decorators, { kind: "field", name: "capacity_kg", static: false, private: false, access: { has: obj => "capacity_kg" in obj, get: obj => obj.capacity_kg, set: (obj, value) => { obj.capacity_kg = value; } }, metadata: _metadata }, _capacity_kg_initializers, _capacity_kg_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            WarehouseEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        warehouse_type = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _warehouse_type_initializers, void 0)); // paddy, finished_goods, by_products, packaging, quarantine
        branch_id = (__runInitializers(this, _warehouse_type_extraInitializers), __runInitializers(this, _branch_id_initializers, void 0));
        branch = (__runInitializers(this, _branch_id_extraInitializers), __runInitializers(this, _branch_initializers, void 0));
        address = (__runInitializers(this, _branch_extraInitializers), __runInitializers(this, _address_initializers, void 0));
        status = (__runInitializers(this, _address_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        capacity_kg = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _capacity_kg_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _capacity_kg_extraInitializers);
        }
    };
    return WarehouseEntity = _classThis;
})();
export { WarehouseEntity };
