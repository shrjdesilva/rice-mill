export class LoginDto {
    username;
    password;
    mfa_code; // If MFA is enabled
}
export class RegisterUserDto {
    employee_id;
    username;
    email;
    password;
    mfa_enabled;
}
export class RefreshTokenDto {
    refresh_token;
}
export class LoginResponseDto {
    access_token;
    refresh_token;
    user;
}
