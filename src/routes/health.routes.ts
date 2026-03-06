import { Hono } from 'hono';
import { ok } from '../core/http/response';

export const healthRoutes = new Hono();

healthRoutes.get('/', (c) => {
  return ok(c, {
    ok: true,
  });
});
