import type { Context, MiddlewareHandler } from 'hono';
import { errorResponse } from './errorHandler';

const ACCESS_CONTROL_ALLOW_METHODS = 'GET,POST,PUT,DELETE,OPTIONS';
const ACCESS_CONTROL_ALLOW_HEADERS =
  'Content-Type, Authorization, X-Request-Id';
const ACCESS_CONTROL_MAX_AGE = '86400';

const parseAllowedOrigins = (rawValue: unknown): Set<string> => {
  if (typeof rawValue !== 'string') {
    return new Set<string>();
  }

  return new Set(
    rawValue
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0)
  );
};

const resolveAllowedOrigins = (c: Context): Set<string> => {
  const env = (c.env ?? {}) as Record<string, unknown>;
  return parseAllowedOrigins(env.CORS_ALLOWED_ORIGINS);
};

const logCors = (
  c: Context,
  event: string,
  origin: string | null,
  allowedOrigins: string[],
  extra: Record<string, unknown> = {}
): void => {
  const method = c.req.method;
  const path = new URL(c.req.url).pathname;
  const requestId = c.get('requestId');

  console.log(
    JSON.stringify({
      requestId,
      module: 'cors',
      event,
      method,
      path,
      origin,
      allowedOrigins,
      ...extra,
    })
  );
};

const applyCorsHeaders = (c: Context, origin: string) => {
  c.header('Vary', 'Origin');
  c.header('Access-Control-Allow-Origin', origin);
  c.header('Access-Control-Allow-Credentials', 'false');
  c.header('Access-Control-Allow-Methods', ACCESS_CONTROL_ALLOW_METHODS);
  c.header('Access-Control-Allow-Headers', ACCESS_CONTROL_ALLOW_HEADERS);
  c.header('Access-Control-Max-Age', ACCESS_CONTROL_MAX_AGE);
};

export const cors: MiddlewareHandler = async (c, next) => {
  const origin = c.req.header('origin');
  const allowedOriginsSet = resolveAllowedOrigins(c);
  const allowedOrigins = [...allowedOriginsSet];

  if (!origin) {
    //logCors(c, 'skip_no_origin', null, allowedOrigins);
    await next();
    return;
  }

  if (!allowedOriginsSet.has(origin)) {
    //logCors(c, 'blocked_origin', origin, allowedOrigins);
    return errorResponse(
      c,
      403,
      'FORBIDDEN',
      'Origin is not allowed by CORS policy.'
    );
  }

  if (c.req.method === 'OPTIONS') {
    //logCors(c, 'preflight_allowed', origin, allowedOrigins, { status: 204 });
    applyCorsHeaders(c, origin);
    return c.body(null, 204);
  }

  //logCors(c, 'request_allowed', origin, allowedOrigins);
  await next();
  applyCorsHeaders(c, origin);
};
