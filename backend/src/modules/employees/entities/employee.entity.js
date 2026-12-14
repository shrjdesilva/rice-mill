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
import { CompanyEntity } from '../company/entities/company.entity';
let DepartmentEntity = (() => {
    let _classDecorators = [Entity('departments')];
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
    let _description_decorators;
    let _description_initializers = [];
    let _description_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _job_designations_decorators;
    let _job_designations_initializers = [];
    let _job_designations_extraInitializers = [];
    var DepartmentEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _company_id_decorators = [Column({ type: 'uuid' })];
            _company_decorators = [ManyToOne(() => CompanyEntity), JoinColumn({ name: 'company_id' })];
            _description_decorators = [Column({ type: 'text', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _job_designations_decorators = [OneToMany(() => JobDesignationEntity, (designation) => designation.department)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _company_id_decorators, { kind: "field", name: "company_id", static: false, private: false, access: { has: obj => "company_id" in obj, get: obj => obj.company_id, set: (obj, value) => { obj.company_id = value; } }, metadata: _metadata }, _company_id_initializers, _company_id_extraInitializers);
            __esDecorate(null, null, _company_decorators, { kind: "field", name: "company", static: false, private: false, access: { has: obj => "company" in obj, get: obj => obj.company, set: (obj, value) => { obj.company = value; } }, metadata: _metadata }, _company_initializers, _company_extraInitializers);
            __esDecorate(null, null, _description_decorators, { kind: "field", name: "description", static: false, private: false, access: { has: obj => "description" in obj, get: obj => obj.description, set: (obj, value) => { obj.description = value; } }, metadata: _metadata }, _description_initializers, _description_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _job_designations_decorators, { kind: "field", name: "job_designations", static: false, private: false, access: { has: obj => "job_designations" in obj, get: obj => obj.job_designations, set: (obj, value) => { obj.job_designations = value; } }, metadata: _metadata }, _job_designations_initializers, _job_designations_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            DepartmentEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        company_id = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _company_id_initializers, void 0));
        company = (__runInitializers(this, _company_id_extraInitializers), __runInitializers(this, _company_initializers, void 0));
        description = (__runInitializers(this, _company_extraInitializers), __runInitializers(this, _description_initializers, void 0));
        status = (__runInitializers(this, _description_extraInitializers), __runInitializers(this, _status_initializers, void 0));
        job_designations = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _job_designations_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _job_designations_extraInitializers);
        }
    };
    return DepartmentEntity = _classThis;
})();
export { DepartmentEntity };
let JobDesignationEntity = (() => {
    let _classDecorators = [Entity('job_designations')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _name_decorators;
    let _name_initializers = [];
    let _name_extraInitializers = [];
    let _department_id_decorators;
    let _department_id_initializers = [];
    let _department_id_extraInitializers = [];
    let _department_decorators;
    let _department_initializers = [];
    let _department_extraInitializers = [];
    let _description_decorators;
    let _description_initializers = [];
    let _description_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _employees_decorators;
    let _employees_initializers = [];
    let _employees_extraInitializers = [];
    var JobDesignationEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _name_decorators = [Column({ type: 'varchar', length: 255 })];
            _department_id_decorators = [Column({ type: 'uuid' })];
            _department_decorators = [ManyToOne(() => DepartmentEntity, (dept) => dept.job_designations), JoinColumn({ name: 'department_id' })];
            _description_decorators = [Column({ type: 'text', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _employees_decorators = [OneToMany(() => EmployeeEntity, (emp) => emp.designation)];
            __esDecorate(null, null, _name_decorators, { kind: "field", name: "name", static: false, private: false, access: { has: obj => "name" in obj, get: obj => obj.name, set: (obj, value) => { obj.name = value; } }, metadata: _metadata }, _name_initializers, _name_extraInitializers);
            __esDecorate(null, null, _department_id_decorators, { kind: "field", name: "department_id", static: false, private: false, access: { has: obj => "department_id" in obj, get: obj => obj.department_id, set: (obj, value) => { obj.department_id = value; } }, metadata: _metadata }, _department_id_initializers, _department_id_extraInitializers);
            __esDecorate(null, null, _department_decorators, { kind: "field", name: "department", static: false, private: false, access: { has: obj => "department" in obj, get: obj => obj.department, set: (obj, value) => { obj.department = value; } }, metadata: _metadata }, _department_initializers, _department_extraInitializers);
            __esDecorate(null, null, _description_decorators, { kind: "field", name: "description", static: false, private: false, access: { has: obj => "description" in obj, get: obj => obj.description, set: (obj, value) => { obj.description = value; } }, metadata: _metadata }, _description_initializers, _description_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _employees_decorators, { kind: "field", name: "employees", static: false, private: false, access: { has: obj => "employees" in obj, get: obj => obj.employees, set: (obj, value) => { obj.employees = value; } }, metadata: _metadata }, _employees_initializers, _employees_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            JobDesignationEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        name = __runInitializers(this, _name_initializers, void 0);
        department_id = (__runInitializers(this, _name_extraInitializers), __runInitializers(this, _department_id_initializers, void 0));
        department = (__runInitializers(this, _department_id_extraInitializers), __runInitializers(this, _department_initializers, void 0));
        description = (__runInitializers(this, _department_extraInitializers), __runInitializers(this, _description_initializers, void 0));
        status = (__runInitializers(this, _description_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, inactive, archived
        employees = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _employees_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _employees_extraInitializers);
        }
    };
    return JobDesignationEntity = _classThis;
})();
export { JobDesignationEntity };
let EmployeeEntity = (() => {
    let _classDecorators = [Entity('employees')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _employee_id_decorators;
    let _employee_id_initializers = [];
    let _employee_id_extraInitializers = [];
    let _first_name_decorators;
    let _first_name_initializers = [];
    let _first_name_extraInitializers = [];
    let _last_name_decorators;
    let _last_name_initializers = [];
    let _last_name_extraInitializers = [];
    let _company_id_decorators;
    let _company_id_initializers = [];
    let _company_id_extraInitializers = [];
    let _company_decorators;
    let _company_initializers = [];
    let _company_extraInitializers = [];
    let _department_id_decorators;
    let _department_id_initializers = [];
    let _department_id_extraInitializers = [];
    let _department_decorators;
    let _department_initializers = [];
    let _department_extraInitializers = [];
    let _designation_id_decorators;
    let _designation_id_initializers = [];
    let _designation_id_extraInitializers = [];
    let _designation_decorators;
    let _designation_initializers = [];
    let _designation_extraInitializers = [];
    let _email_decorators;
    let _email_initializers = [];
    let _email_extraInitializers = [];
    let _phone_decorators;
    let _phone_initializers = [];
    let _phone_extraInitializers = [];
    let _address_decorators;
    let _address_initializers = [];
    let _address_extraInitializers = [];
    let _date_of_birth_decorators;
    let _date_of_birth_initializers = [];
    let _date_of_birth_extraInitializers = [];
    let _hire_date_decorators;
    let _hire_date_initializers = [];
    let _hire_date_extraInitializers = [];
    let _termination_date_decorators;
    let _termination_date_initializers = [];
    let _termination_date_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _reporting_to_id_decorators;
    let _reporting_to_id_initializers = [];
    let _reporting_to_id_extraInitializers = [];
    let _reporting_to_decorators;
    let _reporting_to_initializers = [];
    let _reporting_to_extraInitializers = [];
    let _users_decorators;
    let _users_initializers = [];
    let _users_extraInitializers = [];
    var EmployeeEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _employee_id_decorators = [Column({ type: 'varchar', length: 255, unique: true })];
            _first_name_decorators = [Column({ type: 'varchar', length: 255 })];
            _last_name_decorators = [Column({ type: 'varchar', length: 255 })];
            _company_id_decorators = [Column({ type: 'uuid' })];
            _company_decorators = [ManyToOne(() => CompanyEntity), JoinColumn({ name: 'company_id' })];
            _department_id_decorators = [Column({ type: 'uuid' })];
            _department_decorators = [ManyToOne(() => DepartmentEntity), JoinColumn({ name: 'department_id' })];
            _designation_id_decorators = [Column({ type: 'uuid' })];
            _designation_decorators = [ManyToOne(() => JobDesignationEntity, (designation) => designation.employees), JoinColumn({ name: 'designation_id' })];
            _email_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _phone_decorators = [Column({ type: 'varchar', length: 20, nullable: true })];
            _address_decorators = [Column({ type: 'text', nullable: true })];
            _date_of_birth_decorators = [Column({ type: 'date', nullable: true })];
            _hire_date_decorators = [Column({ type: 'date', nullable: true })];
            _termination_date_decorators = [Column({ type: 'date', nullable: true })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _reporting_to_id_decorators = [Column({ type: 'uuid', nullable: true })];
            _reporting_to_decorators = [ManyToOne(() => EmployeeEntity, { nullable: true }), JoinColumn({ name: 'reporting_to_id' })];
            _users_decorators = [OneToMany(() => UserEntity, (user) => user.employee)];
            __esDecorate(null, null, _employee_id_decorators, { kind: "field", name: "employee_id", static: false, private: false, access: { has: obj => "employee_id" in obj, get: obj => obj.employee_id, set: (obj, value) => { obj.employee_id = value; } }, metadata: _metadata }, _employee_id_initializers, _employee_id_extraInitializers);
            __esDecorate(null, null, _first_name_decorators, { kind: "field", name: "first_name", static: false, private: false, access: { has: obj => "first_name" in obj, get: obj => obj.first_name, set: (obj, value) => { obj.first_name = value; } }, metadata: _metadata }, _first_name_initializers, _first_name_extraInitializers);
            __esDecorate(null, null, _last_name_decorators, { kind: "field", name: "last_name", static: false, private: false, access: { has: obj => "last_name" in obj, get: obj => obj.last_name, set: (obj, value) => { obj.last_name = value; } }, metadata: _metadata }, _last_name_initializers, _last_name_extraInitializers);
            __esDecorate(null, null, _company_id_decorators, { kind: "field", name: "company_id", static: false, private: false, access: { has: obj => "company_id" in obj, get: obj => obj.company_id, set: (obj, value) => { obj.company_id = value; } }, metadata: _metadata }, _company_id_initializers, _company_id_extraInitializers);
            __esDecorate(null, null, _company_decorators, { kind: "field", name: "company", static: false, private: false, access: { has: obj => "company" in obj, get: obj => obj.company, set: (obj, value) => { obj.company = value; } }, metadata: _metadata }, _company_initializers, _company_extraInitializers);
            __esDecorate(null, null, _department_id_decorators, { kind: "field", name: "department_id", static: false, private: false, access: { has: obj => "department_id" in obj, get: obj => obj.department_id, set: (obj, value) => { obj.department_id = value; } }, metadata: _metadata }, _department_id_initializers, _department_id_extraInitializers);
            __esDecorate(null, null, _department_decorators, { kind: "field", name: "department", static: false, private: false, access: { has: obj => "department" in obj, get: obj => obj.department, set: (obj, value) => { obj.department = value; } }, metadata: _metadata }, _department_initializers, _department_extraInitializers);
            __esDecorate(null, null, _designation_id_decorators, { kind: "field", name: "designation_id", static: false, private: false, access: { has: obj => "designation_id" in obj, get: obj => obj.designation_id, set: (obj, value) => { obj.designation_id = value; } }, metadata: _metadata }, _designation_id_initializers, _designation_id_extraInitializers);
            __esDecorate(null, null, _designation_decorators, { kind: "field", name: "designation", static: false, private: false, access: { has: obj => "designation" in obj, get: obj => obj.designation, set: (obj, value) => { obj.designation = value; } }, metadata: _metadata }, _designation_initializers, _designation_extraInitializers);
            __esDecorate(null, null, _email_decorators, { kind: "field", name: "email", static: false, private: false, access: { has: obj => "email" in obj, get: obj => obj.email, set: (obj, value) => { obj.email = value; } }, metadata: _metadata }, _email_initializers, _email_extraInitializers);
            __esDecorate(null, null, _phone_decorators, { kind: "field", name: "phone", static: false, private: false, access: { has: obj => "phone" in obj, get: obj => obj.phone, set: (obj, value) => { obj.phone = value; } }, metadata: _metadata }, _phone_initializers, _phone_extraInitializers);
            __esDecorate(null, null, _address_decorators, { kind: "field", name: "address", static: false, private: false, access: { has: obj => "address" in obj, get: obj => obj.address, set: (obj, value) => { obj.address = value; } }, metadata: _metadata }, _address_initializers, _address_extraInitializers);
            __esDecorate(null, null, _date_of_birth_decorators, { kind: "field", name: "date_of_birth", static: false, private: false, access: { has: obj => "date_of_birth" in obj, get: obj => obj.date_of_birth, set: (obj, value) => { obj.date_of_birth = value; } }, metadata: _metadata }, _date_of_birth_initializers, _date_of_birth_extraInitializers);
            __esDecorate(null, null, _hire_date_decorators, { kind: "field", name: "hire_date", static: false, private: false, access: { has: obj => "hire_date" in obj, get: obj => obj.hire_date, set: (obj, value) => { obj.hire_date = value; } }, metadata: _metadata }, _hire_date_initializers, _hire_date_extraInitializers);
            __esDecorate(null, null, _termination_date_decorators, { kind: "field", name: "termination_date", static: false, private: false, access: { has: obj => "termination_date" in obj, get: obj => obj.termination_date, set: (obj, value) => { obj.termination_date = value; } }, metadata: _metadata }, _termination_date_initializers, _termination_date_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _reporting_to_id_decorators, { kind: "field", name: "reporting_to_id", static: false, private: false, access: { has: obj => "reporting_to_id" in obj, get: obj => obj.reporting_to_id, set: (obj, value) => { obj.reporting_to_id = value; } }, metadata: _metadata }, _reporting_to_id_initializers, _reporting_to_id_extraInitializers);
            __esDecorate(null, null, _reporting_to_decorators, { kind: "field", name: "reporting_to", static: false, private: false, access: { has: obj => "reporting_to" in obj, get: obj => obj.reporting_to, set: (obj, value) => { obj.reporting_to = value; } }, metadata: _metadata }, _reporting_to_initializers, _reporting_to_extraInitializers);
            __esDecorate(null, null, _users_decorators, { kind: "field", name: "users", static: false, private: false, access: { has: obj => "users" in obj, get: obj => obj.users, set: (obj, value) => { obj.users = value; } }, metadata: _metadata }, _users_initializers, _users_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            EmployeeEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        employee_id = __runInitializers(this, _employee_id_initializers, void 0); // Unique identifier like EMP-001
        first_name = (__runInitializers(this, _employee_id_extraInitializers), __runInitializers(this, _first_name_initializers, void 0));
        last_name = (__runInitializers(this, _first_name_extraInitializers), __runInitializers(this, _last_name_initializers, void 0));
        company_id = (__runInitializers(this, _last_name_extraInitializers), __runInitializers(this, _company_id_initializers, void 0));
        company = (__runInitializers(this, _company_id_extraInitializers), __runInitializers(this, _company_initializers, void 0));
        department_id = (__runInitializers(this, _company_extraInitializers), __runInitializers(this, _department_id_initializers, void 0));
        department = (__runInitializers(this, _department_id_extraInitializers), __runInitializers(this, _department_initializers, void 0));
        designation_id = (__runInitializers(this, _department_extraInitializers), __runInitializers(this, _designation_id_initializers, void 0));
        designation = (__runInitializers(this, _designation_id_extraInitializers), __runInitializers(this, _designation_initializers, void 0));
        email = (__runInitializers(this, _designation_extraInitializers), __runInitializers(this, _email_initializers, void 0));
        phone = (__runInitializers(this, _email_extraInitializers), __runInitializers(this, _phone_initializers, void 0));
        address = (__runInitializers(this, _phone_extraInitializers), __runInitializers(this, _address_initializers, void 0));
        date_of_birth = (__runInitializers(this, _address_extraInitializers), __runInitializers(this, _date_of_birth_initializers, void 0));
        hire_date = (__runInitializers(this, _date_of_birth_extraInitializers), __runInitializers(this, _hire_date_initializers, void 0));
        termination_date = (__runInitializers(this, _hire_date_extraInitializers), __runInitializers(this, _termination_date_initializers, void 0));
        status = (__runInitializers(this, _termination_date_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, on_leave, terminated, suspended
        reporting_to_id = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _reporting_to_id_initializers, void 0)); // Manager/supervisor
        reporting_to = (__runInitializers(this, _reporting_to_id_extraInitializers), __runInitializers(this, _reporting_to_initializers, void 0));
        users = (__runInitializers(this, _reporting_to_extraInitializers), __runInitializers(this, _users_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _users_extraInitializers);
        }
    };
    return EmployeeEntity = _classThis;
})();
export { EmployeeEntity };
let UserEntity = (() => {
    let _classDecorators = [Entity('users')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _username_decorators;
    let _username_initializers = [];
    let _username_extraInitializers = [];
    let _email_decorators;
    let _email_initializers = [];
    let _email_extraInitializers = [];
    let _password_hash_decorators;
    let _password_hash_initializers = [];
    let _password_hash_extraInitializers = [];
    let _employee_id_decorators;
    let _employee_id_initializers = [];
    let _employee_id_extraInitializers = [];
    let _employee_decorators;
    let _employee_initializers = [];
    let _employee_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _last_login_decorators;
    let _last_login_initializers = [];
    let _last_login_extraInitializers = [];
    let _mfa_enabled_decorators;
    let _mfa_enabled_initializers = [];
    let _mfa_enabled_extraInitializers = [];
    let _mfa_secret_decorators;
    let _mfa_secret_initializers = [];
    let _mfa_secret_extraInitializers = [];
    let _user_roles_decorators;
    let _user_roles_initializers = [];
    let _user_roles_extraInitializers = [];
    let _audit_logs_decorators;
    let _audit_logs_initializers = [];
    let _audit_logs_extraInitializers = [];
    var UserEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _username_decorators = [Column({ type: 'varchar', length: 255, unique: true })];
            _email_decorators = [Column({ type: 'varchar', length: 255 })];
            _password_hash_decorators = [Column({ type: 'varchar', length: 255 })];
            _employee_id_decorators = [Column({ type: 'uuid' })];
            _employee_decorators = [ManyToOne(() => EmployeeEntity, (emp) => emp.users), JoinColumn({ name: 'employee_id' })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'active' })];
            _last_login_decorators = [Column({ type: 'timestamp', nullable: true })];
            _mfa_enabled_decorators = [Column({ type: 'boolean', default: false })];
            _mfa_secret_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _user_roles_decorators = [OneToMany(() => UserRoleEntity, (ur) => ur.user)];
            _audit_logs_decorators = [OneToMany(() => AuditLogEntity, (log) => log.user)];
            __esDecorate(null, null, _username_decorators, { kind: "field", name: "username", static: false, private: false, access: { has: obj => "username" in obj, get: obj => obj.username, set: (obj, value) => { obj.username = value; } }, metadata: _metadata }, _username_initializers, _username_extraInitializers);
            __esDecorate(null, null, _email_decorators, { kind: "field", name: "email", static: false, private: false, access: { has: obj => "email" in obj, get: obj => obj.email, set: (obj, value) => { obj.email = value; } }, metadata: _metadata }, _email_initializers, _email_extraInitializers);
            __esDecorate(null, null, _password_hash_decorators, { kind: "field", name: "password_hash", static: false, private: false, access: { has: obj => "password_hash" in obj, get: obj => obj.password_hash, set: (obj, value) => { obj.password_hash = value; } }, metadata: _metadata }, _password_hash_initializers, _password_hash_extraInitializers);
            __esDecorate(null, null, _employee_id_decorators, { kind: "field", name: "employee_id", static: false, private: false, access: { has: obj => "employee_id" in obj, get: obj => obj.employee_id, set: (obj, value) => { obj.employee_id = value; } }, metadata: _metadata }, _employee_id_initializers, _employee_id_extraInitializers);
            __esDecorate(null, null, _employee_decorators, { kind: "field", name: "employee", static: false, private: false, access: { has: obj => "employee" in obj, get: obj => obj.employee, set: (obj, value) => { obj.employee = value; } }, metadata: _metadata }, _employee_initializers, _employee_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _last_login_decorators, { kind: "field", name: "last_login", static: false, private: false, access: { has: obj => "last_login" in obj, get: obj => obj.last_login, set: (obj, value) => { obj.last_login = value; } }, metadata: _metadata }, _last_login_initializers, _last_login_extraInitializers);
            __esDecorate(null, null, _mfa_enabled_decorators, { kind: "field", name: "mfa_enabled", static: false, private: false, access: { has: obj => "mfa_enabled" in obj, get: obj => obj.mfa_enabled, set: (obj, value) => { obj.mfa_enabled = value; } }, metadata: _metadata }, _mfa_enabled_initializers, _mfa_enabled_extraInitializers);
            __esDecorate(null, null, _mfa_secret_decorators, { kind: "field", name: "mfa_secret", static: false, private: false, access: { has: obj => "mfa_secret" in obj, get: obj => obj.mfa_secret, set: (obj, value) => { obj.mfa_secret = value; } }, metadata: _metadata }, _mfa_secret_initializers, _mfa_secret_extraInitializers);
            __esDecorate(null, null, _user_roles_decorators, { kind: "field", name: "user_roles", static: false, private: false, access: { has: obj => "user_roles" in obj, get: obj => obj.user_roles, set: (obj, value) => { obj.user_roles = value; } }, metadata: _metadata }, _user_roles_initializers, _user_roles_extraInitializers);
            __esDecorate(null, null, _audit_logs_decorators, { kind: "field", name: "audit_logs", static: false, private: false, access: { has: obj => "audit_logs" in obj, get: obj => obj.audit_logs, set: (obj, value) => { obj.audit_logs = value; } }, metadata: _metadata }, _audit_logs_initializers, _audit_logs_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            UserEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        username = __runInitializers(this, _username_initializers, void 0);
        email = (__runInitializers(this, _username_extraInitializers), __runInitializers(this, _email_initializers, void 0));
        password_hash = (__runInitializers(this, _email_extraInitializers), __runInitializers(this, _password_hash_initializers, void 0));
        employee_id = (__runInitializers(this, _password_hash_extraInitializers), __runInitializers(this, _employee_id_initializers, void 0));
        employee = (__runInitializers(this, _employee_id_extraInitializers), __runInitializers(this, _employee_initializers, void 0));
        status = (__runInitializers(this, _employee_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // active, inactive, suspended, locked
        last_login = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _last_login_initializers, void 0));
        mfa_enabled = (__runInitializers(this, _last_login_extraInitializers), __runInitializers(this, _mfa_enabled_initializers, void 0));
        mfa_secret = (__runInitializers(this, _mfa_enabled_extraInitializers), __runInitializers(this, _mfa_secret_initializers, void 0));
        user_roles = (__runInitializers(this, _mfa_secret_extraInitializers), __runInitializers(this, _user_roles_initializers, void 0));
        audit_logs = (__runInitializers(this, _user_roles_extraInitializers), __runInitializers(this, _audit_logs_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _audit_logs_extraInitializers);
        }
    };
    return UserEntity = _classThis;
})();
export { UserEntity };
