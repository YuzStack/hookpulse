import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { Prisma, PrismaClient, ReplayStatus } from '@/generated/prisma/client';

const connectionString = process.env['DATABASE_URL'];

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const main = async () => {
  const enabledEndpoint = await prisma.endpoint.upsert({
    where: { slug: 'example-endpoint' },
    update: {
      name: 'Example Endpoint',
      description: 'A development endpoint for testing webhook delivery.',
      secret: 'example-development-secret',
      enabled: true,
    },
    create: {
      name: 'Example Endpoint',
      slug: 'example-endpoint',
      description: 'A development endpoint for testing webhook delivery.',
      secret: 'example-development-secret',
      enabled: true,
    },
  });

  await prisma.endpoint.upsert({
    where: { slug: 'disabled-endpoint' },
    update: {
      name: 'Disabled Endpoint',
      description: 'A disabled endpoint used for testing delivery safeguards.',
      secret: null,
      enabled: false,
    },
    create: {
      name: 'Disabled Endpoint',
      slug: 'disabled-endpoint',
      description: 'A disabled endpoint used for testing delivery safeguards.',
      secret: null,
      enabled: false,
    },
  });

  const jsonEvent = await prisma.webhookEvent.upsert({
    where: {
      endpointId_sourceEventId: {
        endpointId: enabledEndpoint.id,
        sourceEventId: 'evt_json_001',
      },
    },
    update: {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-event': 'order.created' },
      rawBody: '{"id":"order-001","status":"created"}',
      payload: { id: 'order-001', status: 'created' },
      queryParams: { mode: 'test', version: '1' },
      contentType: 'application/json',
    },
    create: {
      endpointId: enabledEndpoint.id,
      sourceEventId: 'evt_json_001',
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-event': 'order.created' },
      rawBody: '{"id":"order-001","status":"created"}',
      payload: { id: 'order-001', status: 'created' },
      queryParams: { mode: 'test', version: '1' },
      contentType: 'application/json',
    },
  });

  const textEvent = await prisma.webhookEvent.upsert({
    where: {
      endpointId_sourceEventId: {
        endpointId: enabledEndpoint.id,
        sourceEventId: 'evt_text_002',
      },
    },
    update: {
      method: 'POST',
      headers: { 'content-type': 'text/plain', 'x-event': 'health.ping' },
      rawBody: 'ping from hookpulse',
      payload: Prisma.DbNull,
      queryParams: { source: 'seed' },
      contentType: 'text/plain',
    },
    create: {
      endpointId: enabledEndpoint.id,
      sourceEventId: 'evt_text_002',
      method: 'POST',
      headers: { 'content-type': 'text/plain', 'x-event': 'health.ping' },
      rawBody: 'ping from hookpulse',
      payload: Prisma.DbNull,
      queryParams: { source: 'seed' },
      contentType: 'text/plain',
    },
  });

  await prisma.replayAttempt.upsert({
    where: { id: '10000000-0000-4000-8000-000000000001' },
    update: {
      eventId: jsonEvent.id,
      targetUrl: 'https://example.com/webhooks/orders',
      status: ReplayStatus.SUCCEEDED,
      attemptNumber: 1,
      requestHeaders: { 'content-type': 'application/json' },
      responseStatus: 200,
      responseHeaders: { 'content-type': 'application/json' },
      responseBody: '{"received":true}',
      error: null,
      completedAt: new Date(),
    },
    create: {
      id: '10000000-0000-4000-8000-000000000001',
      eventId: jsonEvent.id,
      targetUrl: 'https://example.com/webhooks/orders',
      status: ReplayStatus.SUCCEEDED,
      attemptNumber: 1,
      requestHeaders: { 'content-type': 'application/json' },
      responseStatus: 200,
      responseHeaders: { 'content-type': 'application/json' },
      responseBody: '{"received":true}',
      error: null,
      completedAt: new Date(),
    },
  });

  await prisma.replayAttempt.upsert({
    where: { id: '10000000-0000-4000-8000-000000000002' },
    update: {
      eventId: jsonEvent.id,
      targetUrl: 'https://example.com/webhooks/orders',
      status: ReplayStatus.FAILED,
      attemptNumber: 2,
      requestHeaders: { 'content-type': 'application/json' },
      responseStatus: 503,
      responseHeaders: { 'content-type': 'text/plain' },
      responseBody: 'service unavailable',
      error: 'Downstream returned 503',
      completedAt: new Date(),
    },
    create: {
      id: '10000000-0000-4000-8000-000000000002',
      eventId: jsonEvent.id,
      targetUrl: 'https://example.com/webhooks/orders',
      status: ReplayStatus.FAILED,
      attemptNumber: 2,
      requestHeaders: { 'content-type': 'application/json' },
      responseStatus: 503,
      responseHeaders: { 'content-type': 'text/plain' },
      responseBody: 'service unavailable',
      error: 'Downstream returned 503',
      completedAt: new Date(),
    },
  });

  await prisma.replayAttempt.upsert({
    where: { id: '10000000-0000-4000-8000-000000000003' },
    update: {
      eventId: textEvent.id,
      targetUrl: 'http://127.0.0.1/webhooks/health',
      status: ReplayStatus.BLOCKED,
      attemptNumber: 1,
      requestHeaders: { 'content-type': 'text/plain' },
      responseStatus: null,
      responseHeaders: Prisma.DbNull,
      responseBody: null,
      error: 'Blocked unsafe loopback target',
      completedAt: new Date(),
    },
    create: {
      id: '10000000-0000-4000-8000-000000000003',
      eventId: textEvent.id,
      targetUrl: 'http://127.0.0.1/webhooks/health',
      status: ReplayStatus.BLOCKED,
      attemptNumber: 1,
      requestHeaders: { 'content-type': 'text/plain' },
      responseStatus: null,
      responseHeaders: Prisma.DbNull,
      responseBody: null,
      error: 'Blocked unsafe loopback target',
      completedAt: new Date(),
    },
  });
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
