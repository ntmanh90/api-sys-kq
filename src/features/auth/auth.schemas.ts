import { z } from 'zod';

export const loginRequestSchema = z
  .object({
    email: z.string().trim().email(),
    password: z.string().min(8),
  })
  .strict();

export const logoutRequestSchema = z.object({}).strict();

export type LoginRequest = z.infer<typeof loginRequestSchema>;
