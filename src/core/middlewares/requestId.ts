import type { MiddlewareHandler } from 'hono';
import '../types/hono';

export const REQUEST_ID_HEADER = 'X-Request-Id';

const generateRequestId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
};

export const requestId: MiddlewareHandler = async (c, next) => {
  const incomingRequestId = c.req.header(REQUEST_ID_HEADER)?.trim();
  const resolvedRequestId =
    incomingRequestId && incomingRequestId.length > 0
      ? incomingRequestId
      : generateRequestId();

  c.set('requestId', resolvedRequestId);
  c.header(REQUEST_ID_HEADER, resolvedRequestId);

  await next();
};
