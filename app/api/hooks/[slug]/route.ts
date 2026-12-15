import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { ingestWebhookSchema } from '@/features/events/schemas/ingest-webhook.schema';
import { ingestWebhook } from '@/features/events/services/webhook-ingestion.service';

const MAX_BODY_LENGTH = 1024 * 1024;

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const parsePayload = (rawBody: string, contentType: string | null) => {
  if (contentType?.includes('application/json') && rawBody.length > 0) {
    try {
      return JSON.parse(rawBody) as unknown;
    } catch {
      return undefined;
    }
  }

  return undefined;
};

const handleWebhook = async (request: NextRequest, context: RouteContext) => {
  const { slug } = await context.params;
  const rawBody = await request.text();

  if (rawBody.length > MAX_BODY_LENGTH) {
    return NextResponse.json({ error: 'Webhook body exceeds the size limit.' }, { status: 413 });
  }

  const headers = Object.fromEntries(request.headers.entries());
  const contentType = request.headers.get('content-type');
  const sourceEventId = request.headers.get('x-hookpulse-event-id') ?? undefined;
  const queryParams = Object.fromEntries(request.nextUrl.searchParams.entries());

  const result = ingestWebhookSchema.safeParse({
    slug,
    method: request.method,
    headers,
    rawBody,
    payload: parsePayload(rawBody, contentType),
    queryParams,
    contentType,
    sourceEventId,
  });

  if (!result.success) {
    const flattened = z.flattenError(result.error);

    return NextResponse.json(
      { error: 'Invalid webhook request.', fieldErrors: flattened.fieldErrors },
      { status: 400 }
    );
  }

  try {
    const ingestion = await ingestWebhook(result.data);

    if (ingestion.status === 'missing') {
      return NextResponse.json({ error: 'Webhook endpoint not found.' }, { status: 404 });
    }

    if (ingestion.status === 'disabled') {
      return NextResponse.json({ error: 'Webhook endpoint is disabled.' }, { status: 403 });
    }

    return NextResponse.json({ id: ingestion.event.id, received: true }, { status: 202 });
  } catch {
    return NextResponse.json({ error: 'Unable to store webhook event.' }, { status: 500 });
  }
};

export const GET = handleWebhook;
export const POST = handleWebhook;
export const PUT = handleWebhook;
export const PATCH = handleWebhook;
export const DELETE = handleWebhook;
