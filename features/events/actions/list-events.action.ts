'use server';

import { z } from 'zod';

import type { ActionResponse } from '@/types/action-response';

import { listEventsByEndpoint } from '@/features/events/services/webhook-ingestion.service';

const listEventsSchema = z.object({
  endpointId: z.uuid(),
  take: z.number().int().positive().max(100).optional(),
});

export const listEventsAction = async (input: unknown): Promise<ActionResponse<unknown>> => {
  const result = listEventsSchema.safeParse(input);

  if (!result.success) {
    return { success: false, error: 'A valid endpoint ID is required.' };
  }

  try {
    const events = await listEventsByEndpoint(result.data.endpointId, result.data.take);

    return { success: true, data: events };
  } catch {
    return { success: false, error: 'Unable to list webhook events.' };
  }
};
