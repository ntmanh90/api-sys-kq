import { Hono } from 'hono';
import { AppError, ERROR_CODES } from '../../core/http/errors';
import { created, paged } from '../../core/http/response';
import {
  templateCreateBodySchema,
  templateListQuerySchema,
  zodIssuesToValidationDetails,
} from './template.schemas';
import { TemplateService } from './template.service';

export const templateRoutes = new Hono();

const templateService = new TemplateService();

templateRoutes.get('/', async (c) => {
  const queryValidation = templateListQuerySchema.safeParse(c.req.query());

  if (!queryValidation.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request query.',
      status: 422,
      details: zodIssuesToValidationDetails(queryValidation.error.issues),
    });
  }

  const result = await templateService.list(queryValidation.data);

  return paged(c, result.items, {
    page: queryValidation.data.page,
    pageSize: queryValidation.data.pageSize,
    total: result.total,
  });
});

templateRoutes.post('/', async (c) => {
  let body: unknown;

  try {
    body = await c.req.json();
  } catch {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid JSON body.',
      status: 400,
    });
  }

  const bodyValidation = templateCreateBodySchema.safeParse(body);

  if (!bodyValidation.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(bodyValidation.error.issues),
    });
  }

  const result = await templateService.create(bodyValidation.data);
  return created(c, result);
});
