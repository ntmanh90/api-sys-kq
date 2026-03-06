import { z } from 'zod';

const planTypeSchema = z.enum(['standard', 'plus']);
const storeStatusSchema = z.enum(['active', 'suspended']);
const isoDateTimeSchema =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const optionalIsoDateSchema = z
  .string()
  .trim()
  .min(1)
  .nullable()
  .optional()
  .refine(
    (value) => {
      if (value === undefined || value === null) {
        return true;
      }

      if (!isoDateTimeSchema.test(value)) {
        return false;
      }

      return Number.isFinite(Date.parse(value));
    },
    {
      message: 'Invalid ISO-8601 date.',
    }
  );

const nullableDescriptionSchema = z.string().trim().max(300).nullable().optional();
const nullablePhoneSchema = z
  .string()
  .trim()
  .max(15)
  .regex(/^\+84\d{9,10}$/, 'Phone must match +84 followed by 9-10 digits.')
  .nullable()
  .optional();
const nullableUrlSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^https?:\/\//, 'Must be a valid http(s) URL.')
  .nullable()
  .optional();
const nullableAssetPathSchema = z.string().trim().max(500).nullable().optional();
const nullableGoogleMapSchema = z.string().trim().max(30).nullable().optional();

export const storesListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
  q: z.string().trim().min(1).optional(),
  sortBy: z
    .enum(['created_at', 'name', 'plus_end_date', 'status', 'plan_type'])
    .default('created_at'),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
  status: storeStatusSchema.optional(),
  plan_type: planTypeSchema.optional(),
});

export const storeIdParamSchema = z
  .object({
    id: z.string().trim().min(1),
  })
  .strict();

export const storeIdPathSchema = z
  .object({
    storeId: z.string().trim().min(1),
  })
  .strict();

export const categoryPathSchema = z
  .object({
    storeId: z.string().trim().min(1),
    categoryId: z.string().trim().min(1),
  })
  .strict();

export const servicePathSchema = z
  .object({
    storeId: z.string().trim().min(1),
    serviceId: z.string().trim().min(1),
  })
  .strict();

export const storeImagePathSchema = z
  .object({
    storeId: z.string().trim().min(1),
    imageId: z.string().trim().min(1),
  })
  .strict();

export const createStoreRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    owner_email: z.string().trim().email().max(120),
    plan_type: planTypeSchema,
    plus_start_date: optionalIsoDateSchema,
    plus_end_date: optionalIsoDateSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.plan_type === 'plus') {
      if (!value.plus_start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plus_start_date'],
          message: 'plus_start_date is required when plan_type=plus.',
        });
      }

      if (!value.plus_end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plus_end_date'],
          message: 'plus_end_date is required when plan_type=plus.',
        });
      }
    }

    if (value.plus_start_date && value.plus_end_date) {
      const start = Date.parse(value.plus_start_date);
      const end = Date.parse(value.plus_end_date);
      if (start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plus_end_date'],
          message: 'Must be >= plus_start_date.',
        });
      }
    }
  });

export const updateStoreRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(120).nullable().optional(),
    plan_type: planTypeSchema.optional(),
    plus_start_date: optionalIsoDateSchema,
    plus_end_date: optionalIsoDateSchema,
    status: storeStatusSchema.optional(),
    description: nullableDescriptionSchema,
    phone: nullablePhoneSchema,
    logo_url: nullableAssetPathSchema,
    google_map: nullableGoogleMapSchema,
    zalo_qr_url: nullableUrlSchema,
    facebook_link: nullableUrlSchema,
    messenger_link: nullableUrlSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['request'],
        message: 'At least one field is required.',
      });
    }

    if (value.plus_start_date && value.plus_end_date) {
      const start = Date.parse(value.plus_start_date);
      const end = Date.parse(value.plus_end_date);
      if (start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plus_end_date'],
          message: 'Must be >= plus_start_date.',
        });
      }
    }
  });

export const setStoreOwnerRequestSchema = z
  .object({
    owner_email: z.string().trim().email().max(120),
  })
  .strict();

export const createCategoryRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    is_visible: z.union([z.literal(0), z.literal(1)]).optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const updateCategoryRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120).nullable().optional(),
    is_visible: z.union([z.literal(0), z.literal(1)]).nullable().optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).nullable().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['request'],
        message: 'At least one field is required.',
      });
    }
  });

const batchServiceItemSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(300).nullable().optional(),
    price_type: z.enum(['price', 'contact']),
    price_value: z.coerce.number().int().min(0).max(9_999_999_999).nullable().optional(),
    thumbnail_url: nullableAssetPathSchema,
    is_visible: z.union([z.literal(0), z.literal(1)]).optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).nullable().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.price_type === 'price' && (value.price_value === null || value.price_value === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price_value'],
        message: 'price_value is required when price_type=price.',
      });
    }
  });

export const batchCreateServicesRequestSchema = z
  .object({
    items: z.array(batchServiceItemSchema).min(1).max(100),
  })
  .strict();

export const updateServiceRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120).nullable().optional(),
    description: z.string().trim().max(300).nullable().optional(),
    price_type: z.enum(['price', 'contact']).nullable().optional(),
    price_value: z.coerce.number().int().min(0).max(9_999_999_999).nullable().optional(),
    thumbnail_url: nullableAssetPathSchema,
    is_visible: z.union([z.literal(0), z.literal(1)]).nullable().optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).nullable().optional(),
    category_id: z.string().trim().min(1).nullable().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['request'],
        message: 'At least one field is required.',
      });
    }
  });

export const upsertPromotionRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(300),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format.'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format.'),
    is_active: z.union([z.literal(0), z.literal(1)]),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.end_date < value.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'end_date must be >= start_date.',
      });
    }
  });

export const upsertStoreMessageTemplateRequestSchema = z
  .object({
    template_text: z.string().trim().min(1).max(3000).optional(),
  })
  .strict();

const createStoreImageItemSchema = z
  .object({
    image_url: z.string().trim().min(1).max(500),
    sort_order: z.coerce.number().int().min(0).max(9999).nullable().optional(),
  })
  .strict();

export const createStoreImagesRequestSchema = z
  .object({
    items: z.array(createStoreImageItemSchema).min(1).max(3),
  })
  .strict();

const reorderStoreImageItemSchema = z
  .object({
    id: z.string().trim().min(1),
    sort_order: z.coerce.number().int().min(0).max(9999),
  })
  .strict();

export const reorderStoreImagesRequestSchema = z
  .object({
    items: z.array(reorderStoreImageItemSchema).min(1).max(3),
  })
  .strict()
  .superRefine((value, ctx) => {
    const idSet = new Set<string>();
    for (const item of value.items) {
      if (idSet.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items'],
          message: 'Duplicate image id in reorder payload.',
        });
        return;
      }

      idSet.add(item.id);
    }
  });

export type StoresListQuery = z.infer<typeof storesListQuerySchema>;
export type CreateStoreRequest = z.infer<typeof createStoreRequestSchema>;
export type UpdateStoreRequest = z.infer<typeof updateStoreRequestSchema>;
export type SetStoreOwnerRequest = z.infer<typeof setStoreOwnerRequestSchema>;
export type CreateCategoryRequest = z.infer<typeof createCategoryRequestSchema>;
export type UpdateCategoryRequest = z.infer<typeof updateCategoryRequestSchema>;
export type BatchCreateServicesRequest = z.infer<
  typeof batchCreateServicesRequestSchema
>;
export type UpdateServiceRequest = z.infer<typeof updateServiceRequestSchema>;
export type UpsertPromotionRequest = z.infer<typeof upsertPromotionRequestSchema>;
export type UpsertStoreMessageTemplateRequest = z.infer<
  typeof upsertStoreMessageTemplateRequestSchema
>;
export type CreateStoreImagesRequest = z.infer<typeof createStoreImagesRequestSchema>;
export type ReorderStoreImagesRequest = z.infer<typeof reorderStoreImagesRequestSchema>;
