# HookPulse Engineering Standards

## Stack & Modern APIs (Zero Deprecated Patterns)

- **Framework:** Next.js 16+ (App Router, Turbopack), React 19+, TypeScript (`strict: true`, `verbatimModuleSyntax: true`), Prisma 7+ (custom output in `generated/prisma`), Zod v4+, Tailwind CSS v4+.
- **Strict API Rules:** Use `z.flattenError()` (never `.flatten()`), `React.SubmitEvent<HTMLFormElement>` (never `React.FormEvent`), and `proxy.ts` if network route protection is needed (never `middleware.ts`).

## Root-Level Feature-Based Modular Architecture (No `src/`)

- `app/`: Thin routing & entry layer only (`layout.tsx`, `page.tsx`, `api/hooks/[endpointId]/route.ts`). Zero complex business or DB logic here.
- `features/<domain>/`: Core business domains (`endpoints/`, `events/`), each containing:
  - `actions/`: Server Actions returning `ActionResponse<T>` (`*.action.ts`)
  - `components/`: Feature-specific UI (`PascalCase.tsx`)
  - `schemas/`: Zod v4 validation schemas & inferred types (`*.schema.ts`)
  - `services/`: Pure DB & business logic (`*.service.ts`)
  - `hooks/`: Custom React hooks (`use*.ts`)
- `components/`: Shared UI (`ui/` primitives and `layout/` elements in `PascalCase.tsx`).
- `lib/`: Singletons & core server utilities (`prisma.ts`).
- `utils/`: Pure stateless helpers with zero React/DB dependencies (`kebab-case.ts`).
- `types/`: Shared TypeScript contracts (`action-response.ts`).

## Code Style & TypeScript Strictness

- **Functions:** Default to arrow functions with parenthesized parameters (`const fn = (param) => ...`) for all React components, Server Actions, services, and helpers. Reserve `function` declarations strictly for dynamic `this` binding.
- **Type Imports:** Always separate type imports using `import type { ... }`. Never import runtime Prisma values/enums into `'use client'` components.
- **Quotes & Coercion:** Single quotes (`'`) for JS/TS and JSX attributes. Always use explicit casting (`Number(val)`, `Boolean(val)`, `String(num)`).
- **Forms:** Prefer uncontrolled forms with `useRef<HTMLFormElement>(null)`, `FormData`, and `useTransition` over multi-state controlled inputs.
- **Path Aliases (`@/*`):** Always use the `@/*` import alias (e.g., `@/lib/prisma`, `@/generated/prisma/client`, `@/features/...`, `@/types/...`) for all cross-folder imports. Never use relative parent traversal (`../` or `../../`).
