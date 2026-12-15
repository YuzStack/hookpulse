'use server';

import type { ActionResponse } from '@/types/action-response';

import { listEndpoints } from '@/features/endpoints/services/endpoint.service';

export const listEndpointsAction = async (): Promise<ActionResponse<unknown>> => {
  try {
    const endpoints = await listEndpoints();

    return { success: true, data: endpoints };
  } catch {
    return { success: false, error: 'Unable to list endpoints.' };
  }
};
