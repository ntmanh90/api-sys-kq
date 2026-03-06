import { Hono } from 'hono';
import { cors } from '../core/middlewares/cors';
import { errorHandler } from '../core/middlewares/errorHandler';
import { logger } from '../core/middlewares/logger';
import { notFound } from '../core/middlewares/notFound';
import { requestId } from '../core/middlewares/requestId';

export function createApp() {
  const app = new Hono();

  app.use('*', requestId);
  app.use('*', logger);
  app.use('*', cors);

  app.onError(errorHandler);
  app.notFound(notFound);

  return app;
}
