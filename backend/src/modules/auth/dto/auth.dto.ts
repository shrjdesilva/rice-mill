export class LoginDto {
  username: string;
  password: string;
  mfa_code?: string; // If MFA is enabled
}

export class RegisterUserDto {
  employee_id: string;
  username: string;
  email: string;
  password: string;
  mfa_enabled?: boolean;
}

export class RefreshTokenDto {
  refresh_token: string;
}

export class LoginResponseDto {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    username: string;
    email: string;
    roles: string[];
  };
}
