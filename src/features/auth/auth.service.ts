import { AppError, ERROR_CODES } from '../../core/http/errors';
import { signJwt } from '../../core/security/jwt';
import { verifyPassword } from '../../core/security/password';
import type { SysApiRepository, SysUserRole } from '../../db/repositories';
import type { LoginRequest } from './auth.schemas';

export type LoginResult = {
  access_token: string;
  token_type: 'Bearer';
};

export type MeResult = {
  id: string;
  email: string;
  role: SysUserRole;
};

export type AuthRuntimeConfig = {
  jwtSecret: string;
  jwtIssuer?: string;
  jwtAudience?: string;
  accessTokenTtlSeconds: number;
};

export class AuthService {
  constructor(private readonly repository: SysApiRepository) {}

  async login(input: LoginRequest, config: AuthRuntimeConfig): Promise<LoginResult> {
    const user = await this.repository.findSysUserByEmail(input.email);
    if (!user || user.status !== 'active') {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid email or password.',
        status: 401,
      });
    }

    const isValidPassword = await verifyPassword(input.password, user.password_hash);
    if (!isValidPassword) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid email or password.',
        status: 401,
      });
    }

    const accessToken = await signJwt(
      {
        email: user.email,
        role: user.role,
      },
      config.jwtSecret,
      {
        subject: user.id,
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
        expiresInSeconds: config.accessTokenTtlSeconds,
      }
    );

    return {
      access_token: accessToken,
      token_type: 'Bearer',
    };
  }

  async me(userId: string): Promise<MeResult> {
    const user = await this.repository.findActiveSysUserById(userId);
    if (!user) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Unauthorized.',
        status: 401,
      });
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
