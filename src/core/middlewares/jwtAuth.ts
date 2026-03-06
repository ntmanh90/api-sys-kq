import type { MiddlewareHandler } from 'hono';
import { AUTH_CONFIG } from '../../app/config';
import { AppError, ERROR_CODES } from '../http/errors';
import type { VerifyJwtOptions } from '../security/jwt';
import { verifyJwt } from '../security/jwt';
import '../types/hono';

export type JwtAuthOptions = VerifyJwtOptions & {
  secret?: string;
};

type EnvRecord = Record<string, unknown>;

const extractBearerToken = (authorizationHeader?: string): string | null => {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token, extra] = authorizationHeader.trim().split(/\s+/);
  if (extra || !scheme || !token) {
    return null;
  }

  if (scheme.toLowerCase() !== 'bearer') {
    return null;
  }

  return token;
};

const resolveJwtSecret = (
  env: EnvRecord | undefined,
  explicitSecret?: string
): string => {
  if (explicitSecret && explicitSecret.length > 0) {
    return explicitSecret;
  }

  const secret = env?.SYS_JWT_SECRET ?? env?.JWT_SECRET;
  if (typeof secret === 'string' && secret.length > 0) {
    return secret;
  }

  throw new AppError({
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'JWT secret is not configured.',
    status: 500,
  });
};

const resolveEnvString = (
  env: EnvRecord | undefined,
  key: string
): string | undefined => {
  const value = env?.[key];
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
};

export const createJwtAuth = (options: JwtAuthOptions = {}): MiddlewareHandler => {
  return async (c, next) => {
    const token = extractBearerToken(c.req.header('Authorization'));
    if (!token) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Missing or invalid Authorization header.',
        status: 401,
      });
    }

    const env = (c.env ?? {}) as EnvRecord;
    const secret = resolveJwtSecret(env, options.secret);
    const issuer =
      options.issuer ??
      resolveEnvString(env, 'JWT_ISSUER') ??
      AUTH_CONFIG.DEFAULT_JWT_ISSUER;
    const audience =
      options.audience ??
      resolveEnvString(env, 'JWT_AUDIENCE') ??
      AUTH_CONFIG.DEFAULT_JWT_AUDIENCE;
    const payload = await verifyJwt(token, secret, {
      issuer,
      audience,
      clockToleranceSeconds: options.clockToleranceSeconds,
    });

    c.set('jwtPayload', payload);
    await next();
  };
};

export const jwtAuth = createJwtAuth();
