import { z } from 'zod';

export const ingestWebhookSchema = z.object({
  slug: z.string().trim().min(1),
  method: z.string().trim().min(1),
  headers: z.record(z.string(), z.string()),
  rawBody: z.string(),
  payload: z.unknown().optional(),
  queryParams: z.record(z.string(), z.unknown()).optional(),
  contentType: z.string().optional().nullable(),
  sourceEventId: z.string().trim().optional().nullable(),
});

export type IngestWebhookInput = z.infer<typeof ingestWebhookSchema>;
