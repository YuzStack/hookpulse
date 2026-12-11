---
name: webhook-replay
description: End-to-end verification workflow for testing HookPulse webhook ingestion and local replay using curl and database inspection. Use whenever verifying that webhook capture or replay works.
---

# Webhook Ingestion & Replay Verification Workflow

Follow these steps when verifying webhook ingestion or replay:

1. **Verify Environment:**
   - Confirm Prisma client is generated in `generated/prisma` (`npx prisma generate`).
   - Confirm Next.js dev server is running on `http://localhost:3000`.

2. **Fire a Simulated External Webhook:**
   - Send a `POST` request with arbitrary JSON and custom headers to an active endpoint slug/ID:
     ```bash
     curl -i -X POST http://localhost:3000/api/hooks/<ENDPOINT_ID> \
       -H 'Content-Type: application/json' \
       -H 'X-Webhook-Source: paystack-sandbox' \
       -H 'X-Signature: sig_test_001' \
       -d '{"event":"charge.success","data":{"reference":"ref_1001","amount":250000}}'
     ```
   - Verify a `200` or `201` response is returned without schema rejection.

3. **Verify Database Persistence & Replay:**
   - Check the captured event in the database (via MCP or Prisma) to confirm headers, method, query string, and raw body match verbatim.
   - Trigger the replay action/endpoint targeting a local test route (`http://localhost:3000/api/health`) and verify the target response status and latency are recorded.
