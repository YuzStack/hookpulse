'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import type { ActionResponse } from '@/types/action-response';
import { createEndpoint } from '@/features/endpoints/services/endpoint.service';
import { createEndpointSchema } from '@/features/endpoints/schemas/create-endpoint.schema';

export const createEndpointAction = async (
  formData: FormData
): Promise<ActionResponse<unknown>> => {
  const nameValue = formData.get('name');
  const slugValue = formData.get('slug');
  const descriptionValue = formData.get('description');
  const secretValue = formData.get('secret');
  const enabledValue = formData.get('enabled');

  const result = createEndpointSchema.safeParse({
    name: nameValue === null ? '' : String(nameValue),
    slug: slugValue === null ? '' : String(slugValue),
    description: descriptionValue === null ? null : String(descriptionValue) || null,
    secret: secretValue === null ? null : String(secretValue) || null,
    enabled: enabledValue !== 'false',
  });

  if (!result.success) {
    const flattened = z.flattenError(result.error);

    return {
      success: false,
      error: 'Please correct the endpoint fields.',
      fieldErrors: flattened.fieldErrors,
    };
  }

  try {
    const endpoint = await createEndpoint(result.data);
    revalidatePath('/');
    revalidatePath('/endpoints');

    return { success: true, data: endpoint };
  } catch {
    return { success: false, error: 'Unable to create endpoint.' };
  }
};
