export class CreatePermissionDto {
  module: string;
  action: string;
  description?: string;
}

export class ListPermissionsDto {
  module?: string;
  action?: string;
  status?: string;
}
