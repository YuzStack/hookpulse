import { z } from 'zod';

export const createEndpointSchema = z.object({
  name: z.string().trim().min(1),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().optional().nullable(),
  secret: z.string().trim().optional().nullable(),
  enabled: z.boolean().default(true),
});

export type CreateEndpointInput = z.infer<typeof createEndpointSchema>;
