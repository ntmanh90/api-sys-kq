import { Hono } from 'hono';
import { AppError, ERROR_CODES } from '../../core/http/errors';
import { ok, paged } from '../../core/http/response';
import { createRequestD1Client, type RuntimeBindings } from '../../core/runtime/bindings';
import { zodIssuesToValidationDetails } from '../../core/validation/zod';
import { jwtAuth } from '../../core/middlewares/jwtAuth';
import { SysApiRepository } from '../../db/repositories';
import {
  leadIdParamSchema,
  leadsListQuerySchema,
  updateLeadStatusRequestSchema,
} from './leads.schemas';
import { LeadsService } from './leads.service';

const resolveBindings = (env: unknown): RuntimeBindings => {
  return (env ?? {}) as RuntimeBindings;
};

const createLeadsService = (bindings: RuntimeBindings): LeadsService => {
  const db = createRequestD1Client(bindings);
  const repository = new SysApiRepository(db);
  return new LeadsService(repository);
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

export const leadsRoutes = new Hono();

leadsRoutes.use('*', jwtAuth);

leadsRoutes.get('/', async (c) => {
  const parsed = leadsListQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request query.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const leadsService = createLeadsService(resolveBindings(c.env));
  const result = await leadsService.list(parsed.data);

  return paged(c, result.items, {
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total: result.total,
  });
});

leadsRoutes.get('/:id', async (c) => {
  const parsedParam = leadIdParamSchema.safeParse(c.req.param());
  if (!parsedParam.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedParam.error.issues),
    });
  }

  const leadsService = createLeadsService(resolveBindings(c.env));
  const lead = await leadsService.getById(parsedParam.data.id);
  return ok(c, lead);
});

leadsRoutes.put('/:id/status', async (c) => {
  const parsedParam = leadIdParamSchema.safeParse(c.req.param());
  if (!parsedParam.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedParam.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = updateLeadStatusRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const leadsService = createLeadsService(resolveBindings(c.env));
  const lead = await leadsService.updateStatusAndGet(parsedParam.data.id, parsedBody.data);

  return ok(c, lead);
});
