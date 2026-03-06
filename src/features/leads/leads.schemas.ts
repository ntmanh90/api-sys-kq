import { z } from 'zod';

const leadStatusSchema = z.enum(['new', 'contacted', 'converted', 'rejected']);
const planTypeSchema = z.enum(['standard', 'plus']);

export const leadsListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
  q: z.string().trim().min(1).optional(),
  status: leadStatusSchema.optional(),
  desired_plan: planTypeSchema.optional(),
  sortBy: z
    .enum(['created_at', 'owner_name', 'shop_name', 'status', 'desired_plan'])
    .default('created_at'),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
});

export const leadIdParamSchema = z
  .object({
    id: z.string().trim().min(1),
  })
  .strict();

export const updateLeadStatusRequestSchema = z
  .object({
    status: leadStatusSchema,
  })
  .strict();

export type LeadsListQuery = z.infer<typeof leadsListQuerySchema>;
export type UpdateLeadStatusRequest = z.infer<typeof updateLeadStatusRequestSchema>;
