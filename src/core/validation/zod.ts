import type { z } from 'zod';

export type ValidationErrorDetail = {
  field: string;
  message: string;
};

export const zodIssuesToValidationDetails = (
  issues: z.ZodIssue[]
): ValidationErrorDetail[] => {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'request',
    message: issue.message,
  }));
};
