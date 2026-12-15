import { z } from 'zod';

export const replayEventSchema = z.object({
  eventId: z.uuid(),
  targetUrl: z.url(),
});

export type ReplayEventInput = z.infer<typeof replayEventSchema>;
