import type { Context, ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { AppError, ERROR_CODES } from '../http/errors';

export type ApiErrorDetail = {
  field: string;
  message: string;
};

type ApiErrorPayload = {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
};

const sanitizeStatus = (value: unknown): ContentfulStatusCode => {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return 500;
  }

  if (value < 400 || value > 599) {
    return 500;
  }

  return value as ContentfulStatusCode;
};

const defaultCodeByStatus = (status: ContentfulStatusCode): string => {
  if (status === 400 || status === 422) {
    return ERROR_CODES.VALIDATION_ERROR;
  }
  if (status === 401) {
    return ERROR_CODES.UNAUTHORIZED;
  }
  if (status === 403) {
    return ERROR_CODES.FORBIDDEN;
  }
  if (status === 404) {
    return ERROR_CODES.NOT_FOUND;
  }
  if (status === 409) {
    return ERROR_CODES.CONFLICT;
  }
  if (status >= 500) {
    return ERROR_CODES.INTERNAL_ERROR;
  }
  return ERROR_CODES.VALIDATION_ERROR;
};

export const errorResponse = (
  c: Context,
  status: ContentfulStatusCode,
  code: string,
  message: string,
  details?: ApiErrorDetail[]
): Response => {
  const payload: ApiErrorPayload = {
    error: {
      code,
      message,
    },
  };

  if (details !== undefined) {
    payload.error.details = details;
  }

  return c.json(payload, status);
};

const normalizeDetails = (details: unknown): ApiErrorDetail[] | undefined => {
  if (!Array.isArray(details)) {
    return undefined;
  }

  const normalized = details
    .filter((item): item is Record<string, unknown> => {
      return typeof item === 'object' && item !== null;
    })
    .map((item) => {
      const field = item.field;
      const message = item.message;

      if (typeof field !== 'string' || typeof message !== 'string') {
        return null;
      }

      return { field, message };
    })
    .filter((item): item is ApiErrorDetail => item !== null);

  return normalized.length > 0 ? normalized : undefined;
};

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppError) {
    const status = sanitizeStatus(err.status);
    return errorResponse(
      c,
      status,
      err.code,
      err.message,
      normalizeDetails(err.details)
    );
  }

  if (err instanceof HTTPException) {
    const status = sanitizeStatus(err.status);
    const message = err.message || 'Invalid request';
    return errorResponse(c, status, defaultCodeByStatus(status), message);
  }

  const maybeError = err as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
    details?: unknown;
  };

  const status = sanitizeStatus(maybeError.status);
  const code =
    typeof maybeError.code === 'string' && maybeError.code.length > 0
      ? maybeError.code
      : defaultCodeByStatus(status);
  const message =
    typeof maybeError.message === 'string' && maybeError.message.length > 0
      ? maybeError.message
      : status >= 500
        ? 'Internal server error'
        : 'Invalid request';

  if (status >= 500) {
    console.error(err);
    return errorResponse(c, status, code, message);
  }

  return errorResponse(c, status, code, message, normalizeDetails(maybeError.details));
};
