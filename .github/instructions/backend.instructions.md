---
applyTo: 'app/api/**,features/**/services/**,features/**/actions/**,features/**/schemas/**,lib/**'
---

# HookPulse Backend, Actions & Ingestion Rules

## Layer Separation (Strict Boundaries)

- `features/<domain>/services/*.service.ts`: Pure database and domain logic using `@/lib/prisma`. Never import `next/headers`, `cookies()`, `NextRequest`, or `NextResponse` inside a service.
- `features/<domain>/actions/*.action.ts`: Server Actions for UI mutations. Validate inputs with Zod v4 `safeParse`, delegate to the service layer, call `revalidatePath`, and return `ActionResponse<T>` from `@/types/action-response`.
- `app/api/**`: Thin HTTP entry points only. Parse request details, invoke a service, and return a clean `NextResponse.json(...)`. Zero direct `prisma.*` calls inside `app/api/`.

## Webhook Ingestion Rules (`/api/hooks/[slug]`)

- **Capture Verbatim:** Accept any HTTP method (`POST`, `PUT`, `PATCH`, `DELETE`, `GET`) and any body format (`application/json`, `application/x-www-form-urlencoded`, `text/plain`, or empty). Always read `await request.text()` first to preserve the exact `rawBody` string, and optionally try `JSON.parse` for the `payload` JSON column without throwing if parsing fails.
- **Header Sanitization:** Strip sensitive headers (`authorization`, `cookie`, `x-api-key`) before storing `headers` in PostgreSQL.
- **Endpoint Validation:** Check that the `Endpoint` exists by `slug` and `enabled === true` (return `404` if missing, `403` if disabled).

## Webhook Replay & SSRF Safety

- **Target Validation:** Validate custom `targetUrl` strings with Zod v4 (`z.url()`). Allow `http:` and `https:` schemes only.
- **SSRF Guardrail:** Block cloud metadata IPs (`169.254.169.254`, `metadata.google.internal`) and private internal network ranges (`10.*`, `172.16-31.*`, `192.168.*`), while **explicitly allowing `localhost` and `127.0.0.1`** so developers can replay webhooks to their local servers.
- **Loop Prevention:** Reject replay requests whose `targetUrl` points back to `/api/hooks/` on the same host, and include an `X-HookPulse-Replay: true` header on outbound replay requests.

## Zod v4 & TypeScript Conventions

- Use Zod v4 APIs (`z.url()`, `z.uuid()`, `safeParse`, `z.flattenError(result.error)`). Never use deprecated `.flatten()` or `z.string().url()`.
- Use arrow functions (`const fn = (param) => ...`) and `import type` throughout.
