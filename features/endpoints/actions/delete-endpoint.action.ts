'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { ActionResponse } from '@/types/action-response';

import { deleteEndpoint } from '@/features/endpoints/services/endpoint.service';

const deleteEndpointSchema = z.object({ id: z.uuid() });

export const deleteEndpointAction = async (input: unknown): Promise<ActionResponse<unknown>> => {
  const result = deleteEndpointSchema.safeParse(input);

  if (!result.success) {
    return { success: false, error: 'A valid endpoint ID is required.' };
  }

  try {
    const endpoint = await deleteEndpoint(result.data.id);
    revalidatePath('/');
    revalidatePath('/endpoints');

    return { success: true, data: endpoint };
  } catch {
    return { success: false, error: 'Unable to delete endpoint.' };
  }
};
