import { Hono } from 'hono';
import { AUTH_CONFIG } from '../../app/config';
import { AppError, ERROR_CODES } from '../../core/http/errors';
import { noContent, ok } from '../../core/http/response';
import {
  createRequestD1Client,
  getBindingInt,
  getBindingString,
  resolveJwtSecret,
  type RuntimeBindings,
} from '../../core/runtime/bindings';
import { jwtAuth } from '../../core/middlewares/jwtAuth';
import { zodIssuesToValidationDetails } from '../../core/validation/zod';
import { SysApiRepository } from '../../db/repositories';
import { loginRequestSchema, logoutRequestSchema } from './auth.schemas';
import { AuthService } from './auth.service';

const resolveBindings = (env: unknown): RuntimeBindings => {
  return (env ?? {}) as RuntimeBindings;
};

const createAuthService = (bindings: RuntimeBindings): AuthService => {
  const db = createRequestD1Client(bindings);
  const repository = new SysApiRepository(db);
  return new AuthService(repository);
};

const parseJsonBody = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid JSON body.',
      status: 400,
    });
  }
};

export const authRoutes = new Hono();
export const meRoutes = new Hono();

authRoutes.post('/login', async (c) => {
  const body = await parseJsonBody(c.req.raw);
  const parsed = loginRequestSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const bindings = resolveBindings(c.env);
  const authService = createAuthService(bindings);

  const result = await authService.login(parsed.data, {
    jwtSecret: resolveJwtSecret(bindings),
    jwtIssuer:
      getBindingString(bindings, 'JWT_ISSUER') ??
      AUTH_CONFIG.DEFAULT_JWT_ISSUER,
    jwtAudience:
      getBindingString(bindings, 'JWT_AUDIENCE') ??
      AUTH_CONFIG.DEFAULT_JWT_AUDIENCE,
    accessTokenTtlSeconds: getBindingInt(
      bindings,
      'ACCESS_TOKEN_TTL_SECONDS',
      AUTH_CONFIG.DEFAULT_ACCESS_TOKEN_TTL_SECONDS
    ),
  });

  return ok(c, result);
});

authRoutes.post('/logout', jwtAuth, async (c) => {
  const rawBody = await c.req.raw.text();
  if (rawBody.trim().length > 0) {
    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawBody);
    } catch {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid JSON body.',
        status: 400,
      });
    }

    const parsed = logoutRequestSchema.safeParse(parsedBody);
    if (!parsed.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Invalid request body.',
        status: 422,
        details: zodIssuesToValidationDetails(parsed.error.issues),
      });
    }
  }

  return noContent(c);
});

meRoutes.use('*', jwtAuth);

meRoutes.get('/', async (c) => {
  const payload = c.get('jwtPayload');
  const userId = typeof payload.sub === 'string' ? payload.sub : '';

  if (userId.length === 0) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Unauthorized.',
      status: 401,
    });
  }

  const bindings = resolveBindings(c.env);
  const authService = createAuthService(bindings);
  const result = await authService.me(userId);

  return ok(c, result);
});
