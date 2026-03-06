import { Hono } from 'hono';
import { AppError, ERROR_CODES } from '../../core/http/errors';
import { ok } from '../../core/http/response';
import { jwtAuth } from '../../core/middlewares/jwtAuth';
import {
  createRequestD1Client,
  getBindingString,
  resolveImagesBinding,
  resolveR2BucketBinding,
  type RuntimeBindings,
} from '../../core/runtime/bindings';
import { zodIssuesToValidationDetails } from '../../core/validation/zod';
import { SysApiRepository } from '../../db/repositories';
import { uploadFieldsSchema } from './uploads.schemas';
import { UploadsService } from './uploads.service';

const resolveBindings = (env: unknown): RuntimeBindings => {
  return (env ?? {}) as RuntimeBindings;
};

const createUploadsService = (bindings: RuntimeBindings): UploadsService => {
  const db = createRequestD1Client(bindings);
  const repository = new SysApiRepository(db);
  return new UploadsService(
    repository,
    resolveR2BucketBinding(bindings, 'MEDIA_BUCKET'),
    resolveImagesBinding(bindings, 'IMAGES'),
    {
      cdnBaseUrl: getBindingString(bindings, 'CDN_BASE_URL'),
    }
  );
};

const getFormValueAsString = (formData: FormData, key: string): string | undefined => {
  const value = formData.get(key);
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
};

export const uploadsRoutes = new Hono();

uploadsRoutes.use('*', jwtAuth);

uploadsRoutes.post('/', async (c) => {
  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid multipart form-data.',
      status: 400,
    });
  }

  const parsedFields = uploadFieldsSchema.safeParse({
    scope: getFormValueAsString(formData, 'scope'),
    storeId: getFormValueAsString(formData, 'storeId'),
    serviceId: getFormValueAsString(formData, 'serviceId'),
  });

  if (!parsedFields.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: zodIssuesToValidationDetails(parsedFields.error.issues),
    });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Invalid request body.',
      status: 422,
      details: [
        {
          field: 'file',
          message: 'File is required.',
        },
      ],
    });
  }

  const uploadsService = createUploadsService(resolveBindings(c.env));
  const result = await uploadsService.upload(parsedFields.data, file, {
    requestId: c.get('requestId'),
  });
  return ok(c, result);
});
