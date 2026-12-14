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
import { Injectable } from '@nestjs/common';
import { Equal } from 'typeorm';
let AuditService = (() => {
    let _classDecorators = [Injectable()];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    var AuditService = class {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            AuditService = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        auditLogRepository;
        approvalWorkflowRepository;
        apiAuditTrailRepository;
        constructor(auditLogRepository, approvalWorkflowRepository, apiAuditTrailRepository) {
            this.auditLogRepository = auditLogRepository;
            this.approvalWorkflowRepository = approvalWorkflowRepository;
            this.apiAuditTrailRepository = apiAuditTrailRepository;
        }
        async logAction(auditData) {
            const auditLog = this.auditLogRepository.create({
                ...auditData,
                timestamp: new Date(),
            });
            return this.auditLogRepository.save(auditLog);
        }
        async getAuditHistory(entityType, entityId) {
            return this.auditLogRepository.find({
                where: { entity_type: Equal(entityType), entity_id: Equal(entityId) },
                order: { created_at: 'DESC' },
                relations: ['user'],
            });
        }
        async getUserAuditHistory(userId, limit = 100) {
            return this.auditLogRepository.find({
                where: { user_id: Equal(userId) },
                order: { created_at: 'DESC' },
                take: limit,
                relations: ['user'],
            });
        }
        async createApprovalWorkflow(workflowData) {
            const workflow = this.approvalWorkflowRepository.create({
                ...workflowData,
                status: 'pending',
                submitted_at: new Date(),
            });
            return this.approvalWorkflowRepository.save(workflow);
        }
        async getPendingApprovals(assignedToUserId) {
            return this.approvalWorkflowRepository.find({
                where: {
                    assigned_to: Equal(assignedToUserId),
                    status: Equal('pending'),
                },
                order: { submitted_at: 'ASC' },
                relations: ['submitted_by_user'],
            });
        }
        async approveWorkflow(workflowId, approvalReason) {
            const workflow = await this.approvalWorkflowRepository.findOneBy({
                id: Equal(workflowId),
            });
            if (!workflow) {
                throw new Error('Approval workflow not found');
            }
            workflow.status = 'approved';
            workflow.approval_reason = approvalReason;
            workflow.approved_at = new Date();
            return this.approvalWorkflowRepository.save(workflow);
        }
        async rejectWorkflow(workflowId, approvalReason) {
            const workflow = await this.approvalWorkflowRepository.findOneBy({
                id: Equal(workflowId),
            });
            if (!workflow) {
                throw new Error('Approval workflow not found');
            }
            workflow.status = 'rejected';
            workflow.approval_reason = approvalReason;
            workflow.rejected_at = new Date();
            return this.approvalWorkflowRepository.save(workflow);
        }
        async logApiCall(apiData) {
            const trail = this.apiAuditTrailRepository.create({
                ...apiData,
                timestamp: new Date(),
            });
            return this.apiAuditTrailRepository.save(trail);
        }
        async getApiAuditTrail(limit = 1000, offset = 0) {
            return this.apiAuditTrailRepository.find({
                order: { timestamp: 'DESC' },
                take: limit,
                skip: offset,
                relations: ['user'],
            });
        }
    };
    return AuditService = _classThis;
})();
export { AuditService };
