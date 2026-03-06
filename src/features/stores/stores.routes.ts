import { Hono } from 'hono';
import { AppError, ERROR_CODES } from '../../core/http/errors';
import { created, noContent, ok, paged } from '../../core/http/response';
import { jwtAuth } from '../../core/middlewares/jwtAuth';
import {
  createRequestD1Client,
  getBindingString,
  type RuntimeBindings,
} from '../../core/runtime/bindings';
import { zodIssuesToValidationDetails } from '../../core/validation/zod';
import { SysApiRepository } from '../../db/repositories';
import {
  batchCreateServicesRequestSchema,
  categoryPathSchema,
  createStoreImagesRequestSchema,
  createCategoryRequestSchema,
  createStoreRequestSchema,
  reorderStoreImagesRequestSchema,
  servicePathSchema,
  setStoreOwnerRequestSchema,
  storeIdParamSchema,
  storeIdPathSchema,
  storeImagePathSchema,
  storesListQuerySchema,
  updateCategoryRequestSchema,
  updateServiceRequestSchema,
  updateStoreRequestSchema,
  upsertPromotionRequestSchema,
  upsertStoreMessageTemplateRequestSchema,
} from './stores.schemas';
import { StoresService } from './stores.service';

const resolveBindings = (env: unknown): RuntimeBindings => {
  return (env ?? {}) as RuntimeBindings;
};

const createStoresService = (bindings: RuntimeBindings): StoresService => {
  const db = createRequestD1Client(bindings);
  const repository = new SysApiRepository(db);
  return new StoresService(repository, {
    shopBaseUrl: getBindingString(bindings, 'SHOP_BASE_URL'),
    cdnBaseUrl: getBindingString(bindings, 'CDN_BASE_URL'),
  });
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

export const storesRoutes = new Hono();

storesRoutes.use('*', jwtAuth);

storesRoutes.delete('/', () => {
  throw new AppError({
    code: ERROR_CODES.VALIDATION_ERROR,
    message: 'Method not allowed.',
    status: 405,
  });
});

storesRoutes.get('/', async (c) => {
  const parsed = storesListQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request query.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.list(parsed.data);

  return paged(c, result.items, {
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total: result.total,
  });
});

storesRoutes.post('/', async (c) => {
  const body = await parseJsonBody(c.req.raw);
  const parsed = createStoreRequestSchema.safeParse(body);

  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.create(parsed.data);

  return created(c, result);
});

storesRoutes.get('/:id', async (c) => {
  const parsed = storeIdParamSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.getById(parsed.data.id);

  return ok(c, result);
});

storesRoutes.delete('/:id', () => {
  throw new AppError({
    code: ERROR_CODES.VALIDATION_ERROR,
    message: 'Method not allowed.',
    status: 405,
  });
});

storesRoutes.put('/:id', async (c) => {
  const parsedParam = storeIdParamSchema.safeParse(c.req.param());
  if (!parsedParam.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedParam.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = updateStoreRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.update(parsedParam.data.id, parsedBody.data);

  return ok(c, result);
});

storesRoutes.put('/:id/owner', async (c) => {
  const parsedParam = storeIdParamSchema.safeParse(c.req.param());
  if (!parsedParam.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedParam.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = setStoreOwnerRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.setOwner(parsedParam.data.id, parsedBody.data);

  return ok(c, result);
});

storesRoutes.delete('/:id/owner', () => {
  throw new AppError({
    code: ERROR_CODES.VALIDATION_ERROR,
    message: 'Method not allowed.',
    status: 405,
  });
});

storesRoutes.get('/:storeId/menu', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const menu = await storesService.getMenu(parsed.data.storeId);
  return ok(c, menu);
});

storesRoutes.post('/:storeId/categories', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = createCategoryRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.createCategory(
    parsed.data.storeId,
    parsedBody.data
  );
  return created(c, result);
});

storesRoutes.put('/:storeId/categories/:categoryId', async (c) => {
  const parsed = categoryPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = updateCategoryRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.updateCategory(
    parsed.data.storeId,
    parsed.data.categoryId,
    parsedBody.data
  );
  return ok(c, result);
});

storesRoutes.post('/:storeId/categories/:categoryId/services\\:batchCreate', async (c) => {
  const parsed = categoryPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = batchCreateServicesRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.batchCreateServices(
    parsed.data.storeId,
    parsed.data.categoryId,
    parsedBody.data
  );

  return created(c, result);
});

storesRoutes.put('/:storeId/services/:serviceId', async (c) => {
  const parsed = servicePathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = updateServiceRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.updateService(
    parsed.data.storeId,
    parsed.data.serviceId,
    parsedBody.data
  );

  return ok(c, result);
});

storesRoutes.get('/:storeId/promotion', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.getPromotion(parsed.data.storeId);

  return ok(c, result);
});

storesRoutes.put('/:storeId/promotion', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = upsertPromotionRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.upsertPromotion(
    parsed.data.storeId,
    parsedBody.data
  );
  return ok(c, result);
});

storesRoutes.get('/:storeId/message-template', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.getStoreMessageTemplate(parsed.data.storeId);
  return ok(c, result);
});

storesRoutes.put('/:storeId/message-template', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = upsertStoreMessageTemplateRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.upsertStoreMessageTemplate(
    parsed.data.storeId,
    parsedBody.data
  );
  return ok(c, result);
});

storesRoutes.get('/:storeId/store-images', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.listStoreImages(parsed.data.storeId);
  return paged(c, result.items, {
    page: 1,
    pageSize: result.items.length,
    total: result.total,
  });
});

storesRoutes.post('/:storeId/store-images', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = createStoreImagesRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.createStoreImages(
    parsed.data.storeId,
    parsedBody.data
  );
  return created(c, result);
});

storesRoutes.put('/:storeId/store-images\\:reorder', async (c) => {
  const parsed = storeIdPathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const body = await parseJsonBody(c.req.raw);
  const parsedBody = reorderStoreImagesRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedBody.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  const result = await storesService.reorderStoreImages(
    parsed.data.storeId,
    parsedBody.data
  );
  return paged(c, result.items, {
    page: 1,
    pageSize: result.items.length,
    total: result.total,
  });
});

storesRoutes.delete('/:storeId/store-images/:imageId', async (c) => {
  const parsed = storeImagePathSchema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request params.',
      status: 422,
      details: zodIssuesToValidationDetails(parsed.error.issues),
    });
  }

  const storesService = createStoresService(resolveBindings(c.env));
  await storesService.deleteStoreImage(parsed.data.storeId, parsed.data.imageId);

  return noContent(c);
});
