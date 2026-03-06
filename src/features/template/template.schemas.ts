import { z } from 'zod';

export const templateListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
  q: z.string().trim().min(1).optional(),
});

export const templateCreateBodySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).optional(),
  })
  .strict();

export type TemplateListQuery = z.infer<typeof templateListQuerySchema>;
export type TemplateCreateBody = z.infer<typeof templateCreateBodySchema>;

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
