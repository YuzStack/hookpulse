'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { ActionResponse } from '@/types/action-response';

import { updateEndpoint } from '@/features/endpoints/services/endpoint.service';
import { updateEndpointSchema } from '@/features/endpoints/schemas/update-endpoint.schema';

export const updateEndpointAction = async (input: unknown): Promise<ActionResponse<unknown>> => {
  const result = updateEndpointSchema.safeParse(input);

  if (!result.success) {
    const flattened = z.flattenError(result.error);

    return {
      success: false,
      error: 'Please correct the endpoint fields.',
      fieldErrors: flattened.fieldErrors,
    };
  }

  try {
    const endpoint = await updateEndpoint(result.data);
    revalidatePath('/');
    revalidatePath('/endpoints');

    return { success: true, data: endpoint };
  } catch {
    return { success: false, error: 'Unable to update endpoint.' };
  }
};
