import type { MiddlewareHandler } from 'hono';
import '../types/hono';

export const logger: MiddlewareHandler = async (c, next) => {
  const startedAt = performance.now();

  try {
    await next();
  } finally {
    const durationMs = Number((performance.now() - startedAt).toFixed(2));
    const method = c.req.method;
    const path = new URL(c.req.url).pathname;
    const status = c.res.status;
    const requestId = c.get('requestId');

    console.log(
      JSON.stringify({
        requestId,
        method,
        path,
        status,
        durationMs,
      })
    );
  }
};
