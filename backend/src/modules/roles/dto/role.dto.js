export class CreateRoleDto {
    name;
    description;
    company_id;
    permission_ids; // Array of permission IDs
}
export class UpdateRoleDto {
    name;
    description;
    permission_ids;
    status;
}
export class AssignRoleToUserDto {
    user_id;
    role_id;
    valid_from;
    valid_until;
}
export class DelegateRoleDto {
    user_id;
    role_id;
    valid_until; // Delegation expiry
    delegation_reason;
    delegated_by; // Current user ID
}
export class CreateApprovalAuthorityDto {
    role_id;
    approval_type;
    scope_type;
    scope_id;
    amount_limit;
    quantity_limit;
    can_delegate;
    requires_mfa;
}
