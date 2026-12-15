import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { z } from 'zod';

import { prisma } from '@/lib/prisma';

import type { Prisma } from '@/generated/prisma/client';

import { ReplayStatus } from '@/generated/prisma/client';

import { replayEventSchema } from '@/features/events/schemas/replay-event.schema';

const MAX_RESPONSE_BODY_LENGTH = 1024 * 1024;
const REPLAY_TIMEOUT_MS = 10_000;

const isPrivateAddress = (address: string) => {
  if (address === 'localhost' || address === '127.0.0.1' || address === '::1') {
    return false;
  }

  if (isIP(address) === 4) {
    const [first, second] = address.split('.').map((part) => Number(part));

    if (first === 10) return true;
    if (first === 169 && second === 254) return true;
    if (first === 172 && second >= 16 && second <= 31) return true;
    if (first === 192 && second === 168) return true;
    if (first === 0) return true;

    return false;
  }

  if (isIP(address) === 6) {
    const normalized = address.toLowerCase();

    return (
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80')
    );
  }

  return false;
};

export const validateReplayTarget = async (targetUrl: string) => {
  const schemaResult = replayEventSchema.shape.targetUrl.safeParse(targetUrl);

  if (!schemaResult.success) {
    return { valid: false as const, error: 'Target URL is invalid.' };
  }

  let parsed: URL;

  try {
    parsed = new URL(targetUrl);
  } catch {
    return { valid: false as const, error: 'Target URL is invalid.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false as const, error: 'Only HTTP and HTTPS targets are allowed.' };
  }

  if (parsed.hostname === 'metadata.google.internal' || parsed.pathname.startsWith('/api/hooks/')) {
    return { valid: false as const, error: 'Target URL is blocked.' };
  }

  if (isIP(parsed.hostname)) {
    if (isPrivateAddress(parsed.hostname)) {
      return { valid: false as const, error: 'Private and link-local targets are blocked.' };
    }

    return { valid: true as const, url: parsed };
  }

  try {
    const addresses = await lookup(parsed.hostname, { all: true, verbatim: true });

    if (addresses.some((address) => isPrivateAddress(address.address))) {
      return { valid: false as const, error: 'Private and link-local targets are blocked.' };
    }
  } catch {
    return { valid: false as const, error: 'Target hostname could not be resolved.' };
  }

  return { valid: true as const, url: parsed };
};

const headersToRecord = (headers: unknown) => {
  if (!headers || typeof headers !== 'object' || Array.isArray(headers)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(headers as Record<string, unknown>)
      .filter(([name]) => {
        const normalized = name.toLowerCase();
        return (
          normalized !== 'host' &&
          normalized !== 'content-length' &&
          normalized !== 'authorization' &&
          normalized !== 'cookie' &&
          normalized !== 'x-api-key'
        );
      })
      .filter(([, value]) => typeof value === 'string')
      .map(([name, value]) => [name, String(value)])
  );
};

const truncateResponseBody = (body: string) => {
  return body.length > MAX_RESPONSE_BODY_LENGTH ? body.slice(0, MAX_RESPONSE_BODY_LENGTH) : body;
};

export const replayEvent = async (eventId: string, targetUrl: string) => {
  const result = replayEventSchema.safeParse({ eventId, targetUrl });

  if (!result.success) {
    return {
      status: 'invalid' as const,
      fieldErrors: z.flattenError(result.error).fieldErrors,
    };
  }

  const event = await prisma.webhookEvent.findUnique({
    where: { id: result.data.eventId },
  });

  if (!event) {
    return { status: 'missing' as const };
  }

  const targetValidation = await validateReplayTarget(result.data.targetUrl);

  if (!targetValidation.valid) {
    const blockedAttempt = await prisma.$transaction(async (transaction) => {
      const aggregate = await transaction.replayAttempt.aggregate({
        where: { eventId: event.id },
        _max: { attemptNumber: true },
      });

      return transaction.replayAttempt.create({
        data: {
          eventId: event.id,
          targetUrl: result.data.targetUrl,
          status: ReplayStatus.BLOCKED,
          attemptNumber: (aggregate._max.attemptNumber ?? 0) + 1,
          error: targetValidation.error,
          completedAt: new Date(),
        },
      });
    });

    return { status: 'blocked' as const, attempt: blockedAttempt };
  }

  const attempt = await prisma.$transaction(async (transaction) => {
    const aggregate = await transaction.replayAttempt.aggregate({
      where: { eventId: event.id },
      _max: { attemptNumber: true },
    });

    const attemptNumber = (aggregate._max.attemptNumber ?? 0) + 1;

    return transaction.replayAttempt.create({
      data: {
        eventId: event.id,
        targetUrl: targetValidation.url.toString(),
        status: ReplayStatus.PENDING,
        attemptNumber,
        requestHeaders: headersToRecord(event.headers) as Prisma.InputJsonObject,
      },
    });
  });

  const method = event.method.toUpperCase();
  const headers = headersToRecord(event.headers);
  headers['X-HookPulse-Replay'] = 'true';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REPLAY_TIMEOUT_MS);

  try {
    const fetchOptions: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };

    if (method !== 'GET' && method !== 'HEAD' && event.rawBody.length > 0) {
      fetchOptions.body = event.rawBody;
    }

    const response = await fetch(targetValidation.url, fetchOptions);
    const responseBody = truncateResponseBody(await response.text());
    const responseHeaders = Object.fromEntries(response.headers.entries());

    const completed = await prisma.replayAttempt.update({
      where: { id: attempt.id },
      data: {
        status: response.ok ? ReplayStatus.SUCCEEDED : ReplayStatus.FAILED,
        responseStatus: response.status,
        responseHeaders: responseHeaders as Prisma.InputJsonObject,
        responseBody,
        completedAt: new Date(),
      },
    });

    return { status: 'completed' as const, attempt: completed };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.name === 'AbortError'
          ? 'Replay timed out'
          : error.message
        : 'Replay request failed';

    const completed = await prisma.replayAttempt.update({
      where: { id: attempt.id },
      data: {
        status: ReplayStatus.FAILED,
        error: message,
        completedAt: new Date(),
      },
    });

    return { status: 'completed' as const, attempt: completed };
  } finally {
    clearTimeout(timeout);
  }
};

export const listReplayAttempts = async (eventId: string) => {
  return prisma.replayAttempt.findMany({
    where: { eventId },
    orderBy: [{ attemptNumber: 'asc' }],
  });
};

export const getReplayAttemptById = async (id: string) => {
  return prisma.replayAttempt.findUnique({ where: { id } });
};
