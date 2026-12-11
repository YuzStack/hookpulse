---
applyTo: 'app/api/**,features/**/services/**,features/**/actions/**,features/**/schemas/**,lib/**,prisma/**'
---

# Backend, Actions & Database Rules

- **Layer Separation:**
  - `services/*.service.ts`: Pure database and domain logic. Never import `next/headers`, `cookies()`, or `NextRequest` inside a service.
  - `actions/*.action.ts`: Validate inputs with Zod v4 `safeParse`, call the service layer, trigger `revalidatePath`, and return a typed `ActionResponse<T>`.
  - `app/api/hooks/[endpointId]/route.ts`: Keep route handlers thin. Capture raw body text, headers, HTTP method, and query params verbatim—never reject incoming third-party webhooks with 400 errors due to unexpected JSON shapes.
- **Zod v4 Standards:** Use `safeParse` and format errors via `z.flattenError(result.error)`. Chain base object schemas with `.refine()` calls.
- **Prisma 7+ Singleton:** Import the Prisma client singleton from `@/lib/prisma` (which wraps the custom `generated/prisma` client). Never instantiate `new PrismaClient()` inside services or routes.
