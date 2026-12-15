import { z } from 'zod';

export const updateEndpointSchema = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).optional(),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    description: z.string().trim().optional().nullable(),
    secret: z.string().trim().optional().nullable(),
    enabled: z.boolean().optional(),
  })
  .refine(
    (input) =>
      input.name !== undefined ||
      input.slug !== undefined ||
      input.description !== undefined ||
      input.secret !== undefined ||
      input.enabled !== undefined,
    { message: 'At least one field must be provided.' }
  );

export type UpdateEndpointInput = z.infer<typeof updateEndpointSchema>;
