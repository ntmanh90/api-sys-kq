import type { NotFoundHandler } from 'hono';
import { errorResponse } from './errorHandler';

export const notFound: NotFoundHandler = (c) => {
  return errorResponse(c, 404, 'NOT_FOUND', 'Resource not found');
};
