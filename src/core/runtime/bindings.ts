import { AppError, ERROR_CODES } from '../http/errors';
import { createD1Client, type D1Client, type D1Database } from '../../db/d1';

export type RuntimeBindings = Record<string, unknown>;

const toNonEmptyString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
};

export const getBindingString = (
  bindings: RuntimeBindings,
  key: string
): string | undefined => {
  return toNonEmptyString(bindings[key]);
};

export const getBindingInt = (
  bindings: RuntimeBindings,
  key: string,
  fallback: number
): number => {
  const rawValue = getBindingString(bindings, key);
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: `Invalid runtime value for ${key}.`,
      status: 500,
    });
  }

  return parsed;
};

export const resolveJwtSecret = (bindings: RuntimeBindings): string => {
  const secret =
    getBindingString(bindings, 'SYS_JWT_SECRET') ??
    getBindingString(bindings, 'JWT_SECRET');

  if (!secret) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'JWT secret is not configured.',
      status: 500,
    });
  }

  return secret;
};

const isD1Database = (value: unknown): value is D1Database => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { prepare?: unknown; batch?: unknown };
  return (
    typeof candidate.prepare === 'function' &&
    typeof candidate.batch === 'function'
  );
};

export const createRequestD1Client = (bindings: RuntimeBindings): D1Client => {
  const rawDb = bindings.DB;
  if (!isD1Database(rawDb)) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'Database binding DB is not configured.',
      status: 500,
    });
  }

  return createD1Client(rawDb);
};

const isR2Bucket = (value: unknown): value is R2Bucket => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { put?: unknown; get?: unknown; delete?: unknown };
  return (
    typeof candidate.put === 'function' &&
    typeof candidate.get === 'function' &&
    typeof candidate.delete === 'function'
  );
};

const isImagesBinding = (value: unknown): value is ImagesBinding => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { input?: unknown; info?: unknown };
  return (
    typeof candidate.input === 'function' &&
    typeof candidate.info === 'function'
  );
};

export const resolveR2BucketBinding = (
  bindings: RuntimeBindings,
  key = 'MEDIA_BUCKET'
): R2Bucket => {
  const rawBucket = bindings[key];
  if (!isR2Bucket(rawBucket)) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: `R2 binding ${key} is not configured.`,
      status: 500,
    });
  }

  return rawBucket;
};

export const resolveImagesBinding = (
  bindings: RuntimeBindings,
  key = 'IMAGES'
): ImagesBinding => {
  const rawImages = bindings[key];
  if (!isImagesBinding(rawImages)) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: `Images binding ${key} is not configured.`,
      status: 500,
    });
  }

  return rawImages;
};
