import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const SENSITIVE_HEADERS = new Set(['authorization', 'cookie', 'x-api-key']);

const handleHealthRequest = async (request: NextRequest) => {
  const rawBody = await request.text();
  const headers = Object.fromEntries(
    Array.from(request.headers.entries()).filter(
      ([name]) => !SENSITIVE_HEADERS.has(name.toLowerCase())
    )
  );

  const replayHeader = request.headers.get('x-hookpulse-replay');

  return NextResponse.json({
    received: true,
    method: request.method,
    pathname: request.nextUrl.pathname,
    queryParams: Object.fromEntries(request.nextUrl.searchParams.entries()),
    headers,
    rawBody,
    replay: replayHeader === 'true',
    receivedAt: new Date().toISOString(),
  });
};

export const GET = handleHealthRequest;
export const POST = handleHealthRequest;
export const PUT = handleHealthRequest;
export const PATCH = handleHealthRequest;
export const DELETE = handleHealthRequest;
