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
import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { UserEntity } from '../employees/entities/employee.entity';
let AuditLogEntity = (() => {
    let _classDecorators = [Entity('audit_logs')];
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
    let _action_decorators;
    let _action_initializers = [];
    let _action_extraInitializers = [];
    let _entity_type_decorators;
    let _entity_type_initializers = [];
    let _entity_type_extraInitializers = [];
    let _entity_id_decorators;
    let _entity_id_initializers = [];
    let _entity_id_extraInitializers = [];
    let _old_values_decorators;
    let _old_values_initializers = [];
    let _old_values_extraInitializers = [];
    let _new_values_decorators;
    let _new_values_initializers = [];
    let _new_values_extraInitializers = [];
    let _reason_decorators;
    let _reason_initializers = [];
    let _reason_extraInitializers = [];
    let _source_device_decorators;
    let _source_device_initializers = [];
    let _source_device_extraInitializers = [];
    let _source_ip_decorators;
    let _source_ip_initializers = [];
    let _source_ip_extraInitializers = [];
    let _approval_id_decorators;
    let _approval_id_initializers = [];
    let _approval_id_extraInitializers = [];
    let _approval_status_decorators;
    let _approval_status_initializers = [];
    let _approval_status_extraInitializers = [];
    let _timestamp_decorators;
    let _timestamp_initializers = [];
    let _timestamp_extraInitializers = [];
    let _metadata_decorators;
    let _metadata_initializers = [];
    let _metadata_extraInitializers = [];
    var AuditLogEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _user_id_decorators = [Column({ type: 'uuid' })];
            _user_decorators = [ManyToOne(() => UserEntity, (user) => user.audit_logs), JoinColumn({ name: 'user_id' })];
            _action_decorators = [Column({ type: 'varchar', length: 50 })];
            _entity_type_decorators = [Column({ type: 'varchar', length: 100 })];
            _entity_id_decorators = [Column({ type: 'uuid' })];
            _old_values_decorators = [Column({ type: 'json', nullable: true })];
            _new_values_decorators = [Column({ type: 'json', nullable: true })];
            _reason_decorators = [Column({ type: 'text', nullable: true })];
            _source_device_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _source_ip_decorators = [Column({ type: 'varchar', length: 255, nullable: true })];
            _approval_id_decorators = [Column({ type: 'uuid', nullable: true })];
            _approval_status_decorators = [Column({ type: 'varchar', length: 50, nullable: true })];
            _timestamp_decorators = [Column({ type: 'timestamp', nullable: true })];
            _metadata_decorators = [Column({ type: 'json', nullable: true })];
            __esDecorate(null, null, _user_id_decorators, { kind: "field", name: "user_id", static: false, private: false, access: { has: obj => "user_id" in obj, get: obj => obj.user_id, set: (obj, value) => { obj.user_id = value; } }, metadata: _metadata }, _user_id_initializers, _user_id_extraInitializers);
            __esDecorate(null, null, _user_decorators, { kind: "field", name: "user", static: false, private: false, access: { has: obj => "user" in obj, get: obj => obj.user, set: (obj, value) => { obj.user = value; } }, metadata: _metadata }, _user_initializers, _user_extraInitializers);
            __esDecorate(null, null, _action_decorators, { kind: "field", name: "action", static: false, private: false, access: { has: obj => "action" in obj, get: obj => obj.action, set: (obj, value) => { obj.action = value; } }, metadata: _metadata }, _action_initializers, _action_extraInitializers);
            __esDecorate(null, null, _entity_type_decorators, { kind: "field", name: "entity_type", static: false, private: false, access: { has: obj => "entity_type" in obj, get: obj => obj.entity_type, set: (obj, value) => { obj.entity_type = value; } }, metadata: _metadata }, _entity_type_initializers, _entity_type_extraInitializers);
            __esDecorate(null, null, _entity_id_decorators, { kind: "field", name: "entity_id", static: false, private: false, access: { has: obj => "entity_id" in obj, get: obj => obj.entity_id, set: (obj, value) => { obj.entity_id = value; } }, metadata: _metadata }, _entity_id_initializers, _entity_id_extraInitializers);
            __esDecorate(null, null, _old_values_decorators, { kind: "field", name: "old_values", static: false, private: false, access: { has: obj => "old_values" in obj, get: obj => obj.old_values, set: (obj, value) => { obj.old_values = value; } }, metadata: _metadata }, _old_values_initializers, _old_values_extraInitializers);
            __esDecorate(null, null, _new_values_decorators, { kind: "field", name: "new_values", static: false, private: false, access: { has: obj => "new_values" in obj, get: obj => obj.new_values, set: (obj, value) => { obj.new_values = value; } }, metadata: _metadata }, _new_values_initializers, _new_values_extraInitializers);
            __esDecorate(null, null, _reason_decorators, { kind: "field", name: "reason", static: false, private: false, access: { has: obj => "reason" in obj, get: obj => obj.reason, set: (obj, value) => { obj.reason = value; } }, metadata: _metadata }, _reason_initializers, _reason_extraInitializers);
            __esDecorate(null, null, _source_device_decorators, { kind: "field", name: "source_device", static: false, private: false, access: { has: obj => "source_device" in obj, get: obj => obj.source_device, set: (obj, value) => { obj.source_device = value; } }, metadata: _metadata }, _source_device_initializers, _source_device_extraInitializers);
            __esDecorate(null, null, _source_ip_decorators, { kind: "field", name: "source_ip", static: false, private: false, access: { has: obj => "source_ip" in obj, get: obj => obj.source_ip, set: (obj, value) => { obj.source_ip = value; } }, metadata: _metadata }, _source_ip_initializers, _source_ip_extraInitializers);
            __esDecorate(null, null, _approval_id_decorators, { kind: "field", name: "approval_id", static: false, private: false, access: { has: obj => "approval_id" in obj, get: obj => obj.approval_id, set: (obj, value) => { obj.approval_id = value; } }, metadata: _metadata }, _approval_id_initializers, _approval_id_extraInitializers);
            __esDecorate(null, null, _approval_status_decorators, { kind: "field", name: "approval_status", static: false, private: false, access: { has: obj => "approval_status" in obj, get: obj => obj.approval_status, set: (obj, value) => { obj.approval_status = value; } }, metadata: _metadata }, _approval_status_initializers, _approval_status_extraInitializers);
            __esDecorate(null, null, _timestamp_decorators, { kind: "field", name: "timestamp", static: false, private: false, access: { has: obj => "timestamp" in obj, get: obj => obj.timestamp, set: (obj, value) => { obj.timestamp = value; } }, metadata: _metadata }, _timestamp_initializers, _timestamp_extraInitializers);
            __esDecorate(null, null, _metadata_decorators, { kind: "field", name: "metadata", static: false, private: false, access: { has: obj => "metadata" in obj, get: obj => obj.metadata, set: (obj, value) => { obj.metadata = value; } }, metadata: _metadata }, _metadata_initializers, _metadata_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            AuditLogEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        user_id = __runInitializers(this, _user_id_initializers, void 0);
        user = (__runInitializers(this, _user_id_extraInitializers), __runInitializers(this, _user_initializers, void 0));
        action = (__runInitializers(this, _user_extraInitializers), __runInitializers(this, _action_initializers, void 0)); // e.g., 'create', 'update', 'delete', 'approve', 'reject', 'post'
        entity_type = (__runInitializers(this, _action_extraInitializers), __runInitializers(this, _entity_type_initializers, void 0)); // e.g., 'User', 'Role', 'Permission', 'PaddyPurchase'
        entity_id = (__runInitializers(this, _entity_type_extraInitializers), __runInitializers(this, _entity_id_initializers, void 0)); // ID of the entity being audited
        old_values = (__runInitializers(this, _entity_id_extraInitializers), __runInitializers(this, _old_values_initializers, void 0)); // Previous state of the record
        new_values = (__runInitializers(this, _old_values_extraInitializers), __runInitializers(this, _new_values_initializers, void 0)); // New state of the record
        reason = (__runInitializers(this, _new_values_extraInitializers), __runInitializers(this, _reason_initializers, void 0)); // Reason for the change (from user input)
        source_device = (__runInitializers(this, _reason_extraInitializers), __runInitializers(this, _source_device_initializers, void 0)); // e.g., 'web', 'mobile', 'api'
        source_ip = (__runInitializers(this, _source_device_extraInitializers), __runInitializers(this, _source_ip_initializers, void 0));
        approval_id = (__runInitializers(this, _source_ip_extraInitializers), __runInitializers(this, _approval_id_initializers, void 0)); // If this action required approval
        approval_status = (__runInitializers(this, _approval_id_extraInitializers), __runInitializers(this, _approval_status_initializers, void 0)); // 'pending', 'approved', 'rejected'
        timestamp = (__runInitializers(this, _approval_status_extraInitializers), __runInitializers(this, _timestamp_initializers, void 0));
        metadata = (__runInitializers(this, _timestamp_extraInitializers), __runInitializers(this, _metadata_initializers, void 0)); // Additional context-specific data
        constructor() {
            super(...arguments);
            __runInitializers(this, _metadata_extraInitializers);
        }
    };
    return AuditLogEntity = _classThis;
})();
export { AuditLogEntity };
let ApprovalWorkflowEntity = (() => {
    let _classDecorators = [Entity('approval_workflows')];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseEntity;
    let _workflow_type_decorators;
    let _workflow_type_initializers = [];
    let _workflow_type_extraInitializers = [];
    let _entity_id_decorators;
    let _entity_id_initializers = [];
    let _entity_id_extraInitializers = [];
    let _entity_type_decorators;
    let _entity_type_initializers = [];
    let _entity_type_extraInitializers = [];
    let _submitted_by_decorators;
    let _submitted_by_initializers = [];
    let _submitted_by_extraInitializers = [];
    let _submitted_by_user_decorators;
    let _submitted_by_user_initializers = [];
    let _submitted_by_user_extraInitializers = [];
    let _assigned_to_decorators;
    let _assigned_to_initializers = [];
    let _assigned_to_extraInitializers = [];
    let _assigned_to_user_decorators;
    let _assigned_to_user_initializers = [];
    let _assigned_to_user_extraInitializers = [];
    let _status_decorators;
    let _status_initializers = [];
    let _status_extraInitializers = [];
    let _submission_reason_decorators;
    let _submission_reason_initializers = [];
    let _submission_reason_extraInitializers = [];
    let _approval_reason_decorators;
    let _approval_reason_initializers = [];
    let _approval_reason_extraInitializers = [];
    let _submitted_at_decorators;
    let _submitted_at_initializers = [];
    let _submitted_at_extraInitializers = [];
    let _approved_at_decorators;
    let _approved_at_initializers = [];
    let _approved_at_extraInitializers = [];
    let _rejected_at_decorators;
    let _rejected_at_initializers = [];
    let _rejected_at_extraInitializers = [];
    let _approval_level_decorators;
    let _approval_level_initializers = [];
    let _approval_level_extraInitializers = [];
    let _metadata_decorators;
    let _metadata_initializers = [];
    let _metadata_extraInitializers = [];
    var ApprovalWorkflowEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _workflow_type_decorators = [Column({ type: 'varchar', length: 50 })];
            _entity_id_decorators = [Column({ type: 'uuid' })];
            _entity_type_decorators = [Column({ type: 'varchar', length: 100 })];
            _submitted_by_decorators = [Column({ type: 'uuid' })];
            _submitted_by_user_decorators = [ManyToOne(() => UserEntity), JoinColumn({ name: 'submitted_by' })];
            _assigned_to_decorators = [Column({ type: 'uuid', nullable: true })];
            _assigned_to_user_decorators = [ManyToOne(() => UserEntity, { nullable: true }), JoinColumn({ name: 'assigned_to' })];
            _status_decorators = [Column({ type: 'varchar', length: 50, default: 'pending' })];
            _submission_reason_decorators = [Column({ type: 'text', nullable: true })];
            _approval_reason_decorators = [Column({ type: 'text', nullable: true })];
            _submitted_at_decorators = [Column({ type: 'timestamp', nullable: true })];
            _approved_at_decorators = [Column({ type: 'timestamp', nullable: true })];
            _rejected_at_decorators = [Column({ type: 'timestamp', nullable: true })];
            _approval_level_decorators = [Column({ type: 'varchar', length: 50, nullable: true })];
            _metadata_decorators = [Column({ type: 'json', nullable: true })];
            __esDecorate(null, null, _workflow_type_decorators, { kind: "field", name: "workflow_type", static: false, private: false, access: { has: obj => "workflow_type" in obj, get: obj => obj.workflow_type, set: (obj, value) => { obj.workflow_type = value; } }, metadata: _metadata }, _workflow_type_initializers, _workflow_type_extraInitializers);
            __esDecorate(null, null, _entity_id_decorators, { kind: "field", name: "entity_id", static: false, private: false, access: { has: obj => "entity_id" in obj, get: obj => obj.entity_id, set: (obj, value) => { obj.entity_id = value; } }, metadata: _metadata }, _entity_id_initializers, _entity_id_extraInitializers);
            __esDecorate(null, null, _entity_type_decorators, { kind: "field", name: "entity_type", static: false, private: false, access: { has: obj => "entity_type" in obj, get: obj => obj.entity_type, set: (obj, value) => { obj.entity_type = value; } }, metadata: _metadata }, _entity_type_initializers, _entity_type_extraInitializers);
            __esDecorate(null, null, _submitted_by_decorators, { kind: "field", name: "submitted_by", static: false, private: false, access: { has: obj => "submitted_by" in obj, get: obj => obj.submitted_by, set: (obj, value) => { obj.submitted_by = value; } }, metadata: _metadata }, _submitted_by_initializers, _submitted_by_extraInitializers);
            __esDecorate(null, null, _submitted_by_user_decorators, { kind: "field", name: "submitted_by_user", static: false, private: false, access: { has: obj => "submitted_by_user" in obj, get: obj => obj.submitted_by_user, set: (obj, value) => { obj.submitted_by_user = value; } }, metadata: _metadata }, _submitted_by_user_initializers, _submitted_by_user_extraInitializers);
            __esDecorate(null, null, _assigned_to_decorators, { kind: "field", name: "assigned_to", static: false, private: false, access: { has: obj => "assigned_to" in obj, get: obj => obj.assigned_to, set: (obj, value) => { obj.assigned_to = value; } }, metadata: _metadata }, _assigned_to_initializers, _assigned_to_extraInitializers);
            __esDecorate(null, null, _assigned_to_user_decorators, { kind: "field", name: "assigned_to_user", static: false, private: false, access: { has: obj => "assigned_to_user" in obj, get: obj => obj.assigned_to_user, set: (obj, value) => { obj.assigned_to_user = value; } }, metadata: _metadata }, _assigned_to_user_initializers, _assigned_to_user_extraInitializers);
            __esDecorate(null, null, _status_decorators, { kind: "field", name: "status", static: false, private: false, access: { has: obj => "status" in obj, get: obj => obj.status, set: (obj, value) => { obj.status = value; } }, metadata: _metadata }, _status_initializers, _status_extraInitializers);
            __esDecorate(null, null, _submission_reason_decorators, { kind: "field", name: "submission_reason", static: false, private: false, access: { has: obj => "submission_reason" in obj, get: obj => obj.submission_reason, set: (obj, value) => { obj.submission_reason = value; } }, metadata: _metadata }, _submission_reason_initializers, _submission_reason_extraInitializers);
            __esDecorate(null, null, _approval_reason_decorators, { kind: "field", name: "approval_reason", static: false, private: false, access: { has: obj => "approval_reason" in obj, get: obj => obj.approval_reason, set: (obj, value) => { obj.approval_reason = value; } }, metadata: _metadata }, _approval_reason_initializers, _approval_reason_extraInitializers);
            __esDecorate(null, null, _submitted_at_decorators, { kind: "field", name: "submitted_at", static: false, private: false, access: { has: obj => "submitted_at" in obj, get: obj => obj.submitted_at, set: (obj, value) => { obj.submitted_at = value; } }, metadata: _metadata }, _submitted_at_initializers, _submitted_at_extraInitializers);
            __esDecorate(null, null, _approved_at_decorators, { kind: "field", name: "approved_at", static: false, private: false, access: { has: obj => "approved_at" in obj, get: obj => obj.approved_at, set: (obj, value) => { obj.approved_at = value; } }, metadata: _metadata }, _approved_at_initializers, _approved_at_extraInitializers);
            __esDecorate(null, null, _rejected_at_decorators, { kind: "field", name: "rejected_at", static: false, private: false, access: { has: obj => "rejected_at" in obj, get: obj => obj.rejected_at, set: (obj, value) => { obj.rejected_at = value; } }, metadata: _metadata }, _rejected_at_initializers, _rejected_at_extraInitializers);
            __esDecorate(null, null, _approval_level_decorators, { kind: "field", name: "approval_level", static: false, private: false, access: { has: obj => "approval_level" in obj, get: obj => obj.approval_level, set: (obj, value) => { obj.approval_level = value; } }, metadata: _metadata }, _approval_level_initializers, _approval_level_extraInitializers);
            __esDecorate(null, null, _metadata_decorators, { kind: "field", name: "metadata", static: false, private: false, access: { has: obj => "metadata" in obj, get: obj => obj.metadata, set: (obj, value) => { obj.metadata = value; } }, metadata: _metadata }, _metadata_initializers, _metadata_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            ApprovalWorkflowEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        workflow_type = __runInitializers(this, _workflow_type_initializers, void 0); // e.g., 'credit_exception', 'stock_adjustment', 'purchase_order'
        entity_id = (__runInitializers(this, _workflow_type_extraInitializers), __runInitializers(this, _entity_id_initializers, void 0)); // ID of the entity awaiting approval
        entity_type = (__runInitializers(this, _entity_id_extraInitializers), __runInitializers(this, _entity_type_initializers, void 0)); // Type of entity being approved
        submitted_by = (__runInitializers(this, _entity_type_extraInitializers), __runInitializers(this, _submitted_by_initializers, void 0)); // User who submitted for approval
        submitted_by_user = (__runInitializers(this, _submitted_by_extraInitializers), __runInitializers(this, _submitted_by_user_initializers, void 0));
        assigned_to = (__runInitializers(this, _submitted_by_user_extraInitializers), __runInitializers(this, _assigned_to_initializers, void 0)); // User who must approve
        assigned_to_user = (__runInitializers(this, _assigned_to_extraInitializers), __runInitializers(this, _assigned_to_user_initializers, void 0));
        status = (__runInitializers(this, _assigned_to_user_extraInitializers), __runInitializers(this, _status_initializers, void 0)); // 'pending', 'approved', 'rejected', 'escalated'
        submission_reason = (__runInitializers(this, _status_extraInitializers), __runInitializers(this, _submission_reason_initializers, void 0));
        approval_reason = (__runInitializers(this, _submission_reason_extraInitializers), __runInitializers(this, _approval_reason_initializers, void 0));
        submitted_at = (__runInitializers(this, _approval_reason_extraInitializers), __runInitializers(this, _submitted_at_initializers, void 0));
        approved_at = (__runInitializers(this, _submitted_at_extraInitializers), __runInitializers(this, _approved_at_initializers, void 0));
        rejected_at = (__runInitializers(this, _approved_at_extraInitializers), __runInitializers(this, _rejected_at_initializers, void 0));
        approval_level = (__runInitializers(this, _rejected_at_extraInitializers), __runInitializers(this, _approval_level_initializers, void 0)); // e.g., 'level_1', 'level_2', 'final'
        metadata = (__runInitializers(this, _approval_level_extraInitializers), __runInitializers(this, _metadata_initializers, void 0)); // Workflow-specific data
        constructor() {
            super(...arguments);
            __runInitializers(this, _metadata_extraInitializers);
        }
    };
    return ApprovalWorkflowEntity = _classThis;
})();
export { ApprovalWorkflowEntity };
let ApiAuditTrailEntity = (() => {
    let _classDecorators = [Entity('api_audit_trails')];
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
    let _method_decorators;
    let _method_initializers = [];
    let _method_extraInitializers = [];
    let _endpoint_decorators;
    let _endpoint_initializers = [];
    let _endpoint_extraInitializers = [];
    let _status_code_decorators;
    let _status_code_initializers = [];
    let _status_code_extraInitializers = [];
    let _request_body_decorators;
    let _request_body_initializers = [];
    let _request_body_extraInitializers = [];
    let _response_body_decorators;
    let _response_body_initializers = [];
    let _response_body_extraInitializers = [];
    let _error_code_decorators;
    let _error_code_initializers = [];
    let _error_code_extraInitializers = [];
    let _error_message_decorators;
    let _error_message_initializers = [];
    let _error_message_extraInitializers = [];
    let _response_time_ms_decorators;
    let _response_time_ms_initializers = [];
    let _response_time_ms_extraInitializers = [];
    let _source_device_decorators;
    let _source_device_initializers = [];
    let _source_device_extraInitializers = [];
    let _source_ip_decorators;
    let _source_ip_initializers = [];
    let _source_ip_extraInitializers = [];
    let _timestamp_decorators;
    let _timestamp_initializers = [];
    let _timestamp_extraInitializers = [];
    var ApiAuditTrailEntity = class extends _classSuper {
        static { _classThis = this; }
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _user_id_decorators = [Column({ type: 'uuid', nullable: true })];
            _user_decorators = [ManyToOne(() => UserEntity, { nullable: true }), JoinColumn({ name: 'user_id' })];
            _method_decorators = [Column({ type: 'varchar', length: 10 })];
            _endpoint_decorators = [Column({ type: 'varchar', length: 500 })];
            _status_code_decorators = [Column({ type: 'integer' })];
            _request_body_decorators = [Column({ type: 'json', nullable: true })];
            _response_body_decorators = [Column({ type: 'json', nullable: true })];
            _error_code_decorators = [Column({ type: 'varchar', length: 50, nullable: true })];
            _error_message_decorators = [Column({ type: 'text', nullable: true })];
            _response_time_ms_decorators = [Column({ type: 'integer', nullable: true })];
            _source_device_decorators = [Column({ type: 'varchar', length: 50, nullable: true })];
            _source_ip_decorators = [Column({ type: 'varchar', length: 50, nullable: true })];
            _timestamp_decorators = [Column({ type: 'timestamp' })];
            __esDecorate(null, null, _user_id_decorators, { kind: "field", name: "user_id", static: false, private: false, access: { has: obj => "user_id" in obj, get: obj => obj.user_id, set: (obj, value) => { obj.user_id = value; } }, metadata: _metadata }, _user_id_initializers, _user_id_extraInitializers);
            __esDecorate(null, null, _user_decorators, { kind: "field", name: "user", static: false, private: false, access: { has: obj => "user" in obj, get: obj => obj.user, set: (obj, value) => { obj.user = value; } }, metadata: _metadata }, _user_initializers, _user_extraInitializers);
            __esDecorate(null, null, _method_decorators, { kind: "field", name: "method", static: false, private: false, access: { has: obj => "method" in obj, get: obj => obj.method, set: (obj, value) => { obj.method = value; } }, metadata: _metadata }, _method_initializers, _method_extraInitializers);
            __esDecorate(null, null, _endpoint_decorators, { kind: "field", name: "endpoint", static: false, private: false, access: { has: obj => "endpoint" in obj, get: obj => obj.endpoint, set: (obj, value) => { obj.endpoint = value; } }, metadata: _metadata }, _endpoint_initializers, _endpoint_extraInitializers);
            __esDecorate(null, null, _status_code_decorators, { kind: "field", name: "status_code", static: false, private: false, access: { has: obj => "status_code" in obj, get: obj => obj.status_code, set: (obj, value) => { obj.status_code = value; } }, metadata: _metadata }, _status_code_initializers, _status_code_extraInitializers);
            __esDecorate(null, null, _request_body_decorators, { kind: "field", name: "request_body", static: false, private: false, access: { has: obj => "request_body" in obj, get: obj => obj.request_body, set: (obj, value) => { obj.request_body = value; } }, metadata: _metadata }, _request_body_initializers, _request_body_extraInitializers);
            __esDecorate(null, null, _response_body_decorators, { kind: "field", name: "response_body", static: false, private: false, access: { has: obj => "response_body" in obj, get: obj => obj.response_body, set: (obj, value) => { obj.response_body = value; } }, metadata: _metadata }, _response_body_initializers, _response_body_extraInitializers);
            __esDecorate(null, null, _error_code_decorators, { kind: "field", name: "error_code", static: false, private: false, access: { has: obj => "error_code" in obj, get: obj => obj.error_code, set: (obj, value) => { obj.error_code = value; } }, metadata: _metadata }, _error_code_initializers, _error_code_extraInitializers);
            __esDecorate(null, null, _error_message_decorators, { kind: "field", name: "error_message", static: false, private: false, access: { has: obj => "error_message" in obj, get: obj => obj.error_message, set: (obj, value) => { obj.error_message = value; } }, metadata: _metadata }, _error_message_initializers, _error_message_extraInitializers);
            __esDecorate(null, null, _response_time_ms_decorators, { kind: "field", name: "response_time_ms", static: false, private: false, access: { has: obj => "response_time_ms" in obj, get: obj => obj.response_time_ms, set: (obj, value) => { obj.response_time_ms = value; } }, metadata: _metadata }, _response_time_ms_initializers, _response_time_ms_extraInitializers);
            __esDecorate(null, null, _source_device_decorators, { kind: "field", name: "source_device", static: false, private: false, access: { has: obj => "source_device" in obj, get: obj => obj.source_device, set: (obj, value) => { obj.source_device = value; } }, metadata: _metadata }, _source_device_initializers, _source_device_extraInitializers);
            __esDecorate(null, null, _source_ip_decorators, { kind: "field", name: "source_ip", static: false, private: false, access: { has: obj => "source_ip" in obj, get: obj => obj.source_ip, set: (obj, value) => { obj.source_ip = value; } }, metadata: _metadata }, _source_ip_initializers, _source_ip_extraInitializers);
            __esDecorate(null, null, _timestamp_decorators, { kind: "field", name: "timestamp", static: false, private: false, access: { has: obj => "timestamp" in obj, get: obj => obj.timestamp, set: (obj, value) => { obj.timestamp = value; } }, metadata: _metadata }, _timestamp_initializers, _timestamp_extraInitializers);
            __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
            ApiAuditTrailEntity = _classThis = _classDescriptor.value;
            if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
            __runInitializers(_classThis, _classExtraInitializers);
        }
        user_id = __runInitializers(this, _user_id_initializers, void 0);
        user = (__runInitializers(this, _user_id_extraInitializers), __runInitializers(this, _user_initializers, void 0));
        method = (__runInitializers(this, _user_extraInitializers), __runInitializers(this, _method_initializers, void 0)); // HTTP method: GET, POST, PUT, DELETE, PATCH
        endpoint = (__runInitializers(this, _method_extraInitializers), __runInitializers(this, _endpoint_initializers, void 0));
        status_code = (__runInitializers(this, _endpoint_extraInitializers), __runInitializers(this, _status_code_initializers, void 0));
        request_body = (__runInitializers(this, _status_code_extraInitializers), __runInitializers(this, _request_body_initializers, void 0));
        response_body = (__runInitializers(this, _request_body_extraInitializers), __runInitializers(this, _response_body_initializers, void 0));
        error_code = (__runInitializers(this, _response_body_extraInitializers), __runInitializers(this, _error_code_initializers, void 0));
        error_message = (__runInitializers(this, _error_code_extraInitializers), __runInitializers(this, _error_message_initializers, void 0));
        response_time_ms = (__runInitializers(this, _error_message_extraInitializers), __runInitializers(this, _response_time_ms_initializers, void 0)); // Response time in milliseconds
        source_device = (__runInitializers(this, _response_time_ms_extraInitializers), __runInitializers(this, _source_device_initializers, void 0));
        source_ip = (__runInitializers(this, _source_device_extraInitializers), __runInitializers(this, _source_ip_initializers, void 0));
        timestamp = (__runInitializers(this, _source_ip_extraInitializers), __runInitializers(this, _timestamp_initializers, void 0));
        constructor() {
            super(...arguments);
            __runInitializers(this, _timestamp_extraInitializers);
        }
    };
    return ApiAuditTrailEntity = _classThis;
})();
export { ApiAuditTrailEntity };
