'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { ActionResponse } from '@/types/action-response';
import { replayEventSchema } from '@/features/events/schemas/replay-event.schema';
import { replayEvent } from '@/features/events/services/webhook-replay.service';

export const replayEventAction = async (input: unknown): Promise<ActionResponse<unknown>> => {
  const result = replayEventSchema.safeParse(input);

  if (!result.success) {
    const flattened = z.flattenError(result.error);

    return {
      success: false,
      error: 'Please provide a valid event ID and target URL.',
      fieldErrors: flattened.fieldErrors,
    };
  }

  try {
    const replay = await replayEvent(result.data.eventId, result.data.targetUrl);

    revalidatePath('/events');

    if (replay.status === 'missing') {
      return { success: false, error: 'Webhook event not found.' };
    }

    if (replay.status === 'invalid') {
      return {
        success: false,
        error: 'Please provide a valid replay target.',
        fieldErrors: replay.fieldErrors,
      };
    }

    if (replay.status === 'blocked') {
      return { success: false, error: 'Replay target was blocked for safety.' };
    }

    return { success: true, data: replay.attempt };
  } catch {
    return { success: false, error: 'Unable to replay webhook event.' };
  }
};
