export class AuthResponseDto {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company_id: string;
  roles: Array<{
    id: string;
    name: string;
    permissions: Array<{ id: string; module: string; action: string }>;
  }>;
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
