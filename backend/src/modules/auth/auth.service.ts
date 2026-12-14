import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { UserEntity } from './entities/user.entity.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { EmployeeEntity } from '../employees/entities/employee.entity.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private usersRepository: Repository<UserEntity>,
    @InjectRepository(EmployeeEntity)
    private employeesRepository: Repository<EmployeeEntity>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, first_name, last_name, company_id, employee_id } = registerDto;

    const existingUser = await this.usersRepository.findOne({
      where: { email, company_id } as any,
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists in this company');
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = new UserEntity();
    user.email = email;
    user.password_hash = password_hash;
    user.company_id = company_id;
    user.employee_id = employee_id || (null as any);
    user.is_active = true;

    const savedUser = await this.usersRepository.save(user);

    const { access_token, refresh_token, expires_in } = this.generateTokens(
      savedUser.id,
      savedUser.company_id,
    );

    savedUser.refresh_token_hash = await bcrypt.hash(refresh_token, 10);
    savedUser.refresh_token_expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.usersRepository.save(savedUser);

    return this.formatAuthResponse(savedUser, access_token, refresh_token, expires_in);
  }

  async login(loginDto: LoginDto, company_id?: string): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // If company_id is not provided, search for user by email only (find in any company)
    // If company_id is provided, search for user in that specific company
    const whereClause = company_id && company_id.trim() 
      ? { email, company_id } 
      : { email };

    const user = await this.usersRepository.findOne({
      where: whereClause as any,
      relations: ['roles'],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('User account is disabled');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      await this.recordLoginAttempt(user.company_id, user.id, email, 'FAILED_INVALID_PASSWORD', 'Invalid password');
      throw new UnauthorizedException('Invalid credentials');
    }

    const { access_token, refresh_token, expires_in } = this.generateTokens(
      user.id,
      user.company_id,
    );

    user.last_login = new Date();
    user.refresh_token_hash = await bcrypt.hash(refresh_token, 10);
    user.refresh_token_expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.usersRepository.save(user);
    await this.recordLoginAttempt(user.company_id, user.id, email, 'SUCCESS', null);

    return this.formatAuthResponse(user, access_token, refresh_token, expires_in);
  }

  private async recordLoginAttempt(
    companyId: string | null,
    userId: string | null,
    email: string,
    status: string,
    failureReason: string | null,
  ): Promise<void> {
    try {
      const mgr = (this.usersRepository as any)?.manager;
      if (mgr?.query) {
        await mgr.query(
          `INSERT INTO user_login_history (id, company_id, user_id, email, status, failure_reason)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [randomUUID(), companyId, userId, email, status, failureReason],
        );
      }
    } catch {
      // Non-blocking audit write
    }
  }

  async refreshToken(refresh_token: string): Promise<{ access_token: string; expires_in: number }> {
    if (!refresh_token) {
      throw new UnauthorizedException('Refresh token is required');
    }

    try {
      const payload = this.jwtService.verify(refresh_token, {
        secret: this.getRefreshSecret(),
      });

      const user = await this.usersRepository.findOne({
        where: { id: payload.sub } as any,
      });

      if (!user || !user.is_active || !user.refresh_token_hash) {
        throw new UnauthorizedException('Session expired or revoked');
      }

      if (user.refresh_token_expires_at && user.refresh_token_expires_at <= new Date()) {
        throw new UnauthorizedException('Refresh token has expired');
      }

      const matchesStored = await bcrypt.compare(refresh_token, user.refresh_token_hash);
      if (!matchesStored) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }

      const { access_token, expires_in } = this.generateAccessToken(user.id, user.company_id);

      return { access_token, expires_in };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const { old_password, new_password, confirm_password } = changePasswordDto;

    if (new_password !== confirm_password) {
      throw new BadRequestException('Passwords do not match');
    }

    if (new_password === old_password) {
      throw new BadRequestException('New password must be different from old password');
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId } as any,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(old_password, user.password_hash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.password_hash = await bcrypt.hash(new_password, 10);
    await this.usersRepository.save(user);

    return { message: 'Password changed successfully' };
  }

  async getCurrentUser(userId: string): Promise<any> {
    const user = await this.usersRepository.findOne({
      where: { id: userId } as any,
      relations: ['roles', 'employee'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      company_id: user.company_id,
      is_active: user.is_active,
      roles: user.roles,
      employee: user.employee,
      last_login: user.last_login,
    };
  }

  async logout(userId: string): Promise<{ message: string }> {
    const user = await this.usersRepository.findOne({
      where: { id: userId } as any,
    });

    if (user) {
      user.refresh_token_hash = null as any;
      user.refresh_token_expires_at = null as any;
      await this.usersRepository.save(user);
    }

    return { message: 'Logged out successfully' };
  }

  private getRefreshSecret(): string {
    return (
      process.env.JWT_REFRESH_SECRET ||
      process.env.JWT_SECRET ||
      'your-jwt-refresh-secret-key'
    );
  }

  private generateTokens(
    userId: string,
    companyId: string,
  ): { access_token: string; refresh_token: string; expires_in: number } {
    return {
      ...this.generateAccessToken(userId, companyId),
      refresh_token: this.jwtService.sign(
        { sub: userId, company_id: companyId },
        { secret: this.getRefreshSecret(), expiresIn: '7d' },
      ),
    };
  }

  private generateAccessToken(
    userId: string,
    companyId: string,
  ): { access_token: string; expires_in: number } {
    const expires_in = 15 * 60; // 15 minutes in seconds
    const access_token = this.jwtService.sign(
      { sub: userId, company_id: companyId },
      { secret: process.env.JWT_SECRET, expiresIn: expires_in },
    );

    return { access_token, expires_in };
  }

  private formatAuthResponse(
    user: UserEntity,
    access_token: string,
    refresh_token: string,
    expires_in: number,
  ): AuthResponseDto {
    return {
      id: user.id,
      email: user.email,
      first_name: user.employee?.first_name || '',
      last_name: user.employee?.last_name || '',
      company_id: user.company_id,
      roles: user.roles?.map((role: any) => ({
        id: role.id,
        name: role.name,
        permissions: role.permissions?.map((permission: any) => ({
          id: permission.id,
          module: permission.module,
          action: permission.action,
        })) || [],
      })) || [],
      access_token,
      refresh_token,
      token_type: 'Bearer',
      expires_in,
    };
  }
}
