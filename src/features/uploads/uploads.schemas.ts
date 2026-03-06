import { z } from 'zod';

export const uploadScopeSchema = z.enum([
  'store.logo',
  'store.image',
  'service.thumb',
]);

export const uploadFieldsSchema = z
  .object({
    scope: uploadScopeSchema,
    storeId: z.string().trim().min(1),
    serviceId: z.string().trim().min(1).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.scope === 'service.thumb' && !value.serviceId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serviceId'],
        message: 'serviceId is required when scope=service.thumb.',
      });
    }
  });

export type UploadScope = z.infer<typeof uploadScopeSchema>;
export type UploadFields = z.infer<typeof uploadFieldsSchema>;
