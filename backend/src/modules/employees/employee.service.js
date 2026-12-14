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
let EmployeeService = (() => {
    let _classDecorators = [Injectable()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var EmployeeService = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            EmployeeService = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        departmentRepository;
        designationRepository;
        employeeRepository;
        constructor(departmentRepository, designationRepository, employeeRepository) {
            this.departmentRepository = departmentRepository;
            this.designationRepository = designationRepository;
            this.employeeRepository = employeeRepository;
        }
        // Department management
        async createDepartment(companyId, name, description) {
            const existing = await this.departmentRepository.findOneBy({
                company_id: companyId,
                name,
            });
            if (existing) {
                throw new ConflictException(`Department "${name}" already exists in this company`);
            }
            const department = this.departmentRepository.create({
                company_id: companyId,
                name,
                description,
                status: 'active',
            });
            return this.departmentRepository.save(department);
        }
        async getDepartmentById(id) {
            const department = await this.departmentRepository.findOne({
                where: { id: Equal(id) },
                relations: ['job_designations'],
            });
            if (!department) {
                throw new NotFoundException(`Department with ID ${id} not found`);
            }
            return department;
        }
        async getDepartmentsByCompany(companyId) {
            return this.departmentRepository.find({
                where: { company_id: Equal(companyId) },
                relations: ['job_designations'],
            });
        }
        // Job Designation management
        async createJobDesignation(departmentId, name, description) {
            const department = await this.getDepartmentById(departmentId);
            const existing = await this.designationRepository.findOneBy({
                department_id: departmentId,
                name,
            });
            if (existing) {
                throw new ConflictException(`Designation "${name}" already exists in this department`);
            }
            const designation = this.designationRepository.create({
                department_id: departmentId,
                name,
                description,
                status: 'active',
            });
            return this.designationRepository.save(designation);
        }
        async getDesignationById(id) {
            const designation = await this.designationRepository.findOne({
                where: { id: Equal(id) },
                relations: ['employees'],
            });
            if (!designation) {
                throw new NotFoundException(`Job designation with ID ${id} not found`);
            }
            return designation;
        }
        async getDesignationsByDepartment(departmentId) {
            return this.designationRepository.find({
                where: { department_id: Equal(departmentId) },
            });
        }
        // Employee management
        async createEmployee(createEmployeeData) {
            const existing = await this.employeeRepository.findOneBy({
                employee_id: createEmployeeData.employee_id,
            });
            if (existing) {
                throw new ConflictException(`Employee with ID ${createEmployeeData.employee_id} already exists`);
            }
            const employee = this.employeeRepository.create({
                ...createEmployeeData,
                status: 'active',
            });
            return this.employeeRepository.save(employee);
        }
        async getEmployeeById(id) {
            const employee = await this.employeeRepository.findOne({
                where: { id: Equal(id) },
                relations: ['company', 'department', 'designation', 'users'],
            });
            if (!employee) {
                throw new NotFoundException(`Employee with ID ${id} not found`);
            }
            return employee;
        }
        async getEmployeeByEmployeeId(employeeId) {
            const employee = await this.employeeRepository.findOne({
                where: { employee_id: Equal(employeeId) },
                relations: ['company', 'department', 'designation', 'users'],
            });
            if (!employee) {
                throw new NotFoundException(`Employee with ID ${employeeId} not found`);
            }
            return employee;
        }
        async getEmployeesByCompany(companyId) {
            return this.employeeRepository.find({
                where: { company_id: Equal(companyId) },
                relations: ['department', 'designation'],
            });
        }
        async updateEmployee(id, updateData) {
            const employee = await this.getEmployeeById(id);
            if (updateData.employee_id && updateData.employee_id !== employee.employee_id) {
                const existing = await this.employeeRepository.findOneBy({
                    employee_id: updateData.employee_id,
                });
                if (existing) {
                    throw new ConflictException('Another employee with this ID already exists');
                }
            }
            Object.assign(employee, updateData);
            return this.employeeRepository.save(employee);
        }
        async terminateEmployee(id, terminationDate = new Date()) {
            const employee = await this.getEmployeeById(id);
            employee.status = 'terminated';
            employee.termination_date = terminationDate;
            return this.employeeRepository.save(employee);
        }
        async changeDesignation(employeeId, newDesignationId) {
            const employee = await this.getEmployeeById(employeeId);
            const designation = await this.getDesignationById(newDesignationId);
            employee.designation_id = newDesignationId;
            return this.employeeRepository.save(employee);
        }
        async getEmployeesByDesignation(designationId) {
            return this.employeeRepository.find({
                where: { designation_id: Equal(designationId) },
                relations: ['company', 'department'],
            });
        }
        async seedInitialDesignations(companyId) {
            // Check if already seeded
            const admin = await this.departmentRepository.findOneBy({
                company_id: companyId,
                name: 'Administration',
            });
            if (admin) {
                return; // Already seeded
            }
            // Create initial departments
            const adminDept = await this.createDepartment(companyId, 'Administration');
            const salesDept = await this.createDepartment(companyId, 'Sales');
            const operationsDept = await this.createDepartment(companyId, 'Operations');
            const financeDept = await this.createDepartment(companyId, 'Finance');
            const procurementDept = await this.createDepartment(companyId, 'Procurement');
            // Create initial designations per instructions
            await this.createJobDesignation(adminDept.id, 'AGM', 'Assistant General Manager');
            await this.createJobDesignation(financeDept.id, 'Accountant -- Head Office', 'Head of Finance');
            await this.createJobDesignation(financeDept.id, 'Accountant Executive');
            await this.createJobDesignation(salesDept.id, 'Sales Manager');
            await this.createJobDesignation(salesDept.id, 'Sales Executive');
            await this.createJobDesignation(operationsDept.id, 'Mill Operations Manager');
            await this.createJobDesignation(operationsDept.id, 'Mill Manager');
            await this.createJobDesignation(adminDept.id, 'Admin');
            await this.createJobDesignation(operationsDept.id, 'Production Supervisor');
            await this.createJobDesignation(operationsDept.id, 'Store Keeper');
            await this.createJobDesignation(operationsDept.id, 'Drivers');
            await this.createJobDesignation(adminDept.id, 'Cook');
            await this.createJobDesignation(operationsDept.id, 'Labourers');
            await this.createJobDesignation(operationsDept.id, 'Boiler Operator');
        }
    };
    return EmployeeService = _classThis;
})();
export { EmployeeService };
