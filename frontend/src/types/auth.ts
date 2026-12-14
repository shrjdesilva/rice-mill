export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  company_id: string;
  employee_id?: string;
}

export interface AuthPermission {
  id: string;
  module: string;
  action: string;
  description?: string | null;
}

export interface AuthRole {
  id: string;
  name: string;
  permissions: AuthPermission[];
}

export interface AuthResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company_id: string;
  roles: AuthRole[];
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
