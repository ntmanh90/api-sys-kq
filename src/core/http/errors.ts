import type { StatusCode } from 'hono/utils/http-status';

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type AppErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export type AppErrorParams = {
  code: AppErrorCode;
  message: string;
  status: StatusCode;
  details?: unknown;
};

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly status: StatusCode;
  public readonly details?: unknown;

  constructor({ code, message, status, details }: AppErrorParams) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
