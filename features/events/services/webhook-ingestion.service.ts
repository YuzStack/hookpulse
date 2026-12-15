import { prisma } from '@/lib/prisma';

import type { Prisma } from '@/generated/prisma/client';
import type { IngestWebhookInput } from '@/features/events/schemas/ingest-webhook.schema';

export type IngestionResult =
  | { status: 'accepted'; event: Awaited<ReturnType<typeof prisma.webhookEvent.create>> }
  | { status: 'missing' }
  | { status: 'disabled' };

const sensitiveHeaders = new Set(['authorization', 'cookie', 'x-api-key']);

export const sanitizeHeaders = (headers: Record<string, string>) => {
  return Object.fromEntries(
    Object.entries(headers).filter(([name]) => !sensitiveHeaders.has(name.toLowerCase()))
  );
};

export const ingestWebhook = async (input: IngestWebhookInput): Promise<IngestionResult> => {
  const endpoint = await prisma.endpoint.findUnique({
    where: { slug: input.slug },
  });

  if (!endpoint) {
    return { status: 'missing' };
  }

  if (!endpoint.enabled) {
    return { status: 'disabled' };
  }

  const headers = sanitizeHeaders(input.headers);

  const event = await prisma.webhookEvent.create({
    data: {
      endpointId: endpoint.id,
      sourceEventId: input.sourceEventId,
      method: input.method,
      headers: headers as Prisma.InputJsonObject,
      rawBody: input.rawBody,
      payload: input.payload as Prisma.InputJsonValue | undefined,
      queryParams: input.queryParams as Prisma.InputJsonObject | undefined,
      contentType: input.contentType,
    },
  });

  return { status: 'accepted', event };
};

export const findEventById = async (id: string) => {
  return prisma.webhookEvent.findUnique({
    where: { id },
    include: { endpoint: true, attempts: { orderBy: { startedAt: 'asc' } } },
  });
};

export const listEventsByEndpoint = async (endpointId: string, take = 50) => {
  return prisma.webhookEvent.findMany({
    where: { endpointId },
    include: { attempts: { orderBy: { startedAt: 'desc' } } },
    orderBy: { receivedAt: 'desc' },
    take,
  });
};
