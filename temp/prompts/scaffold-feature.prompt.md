---
agent: agent
description: Scaffolds a vertical domain feature slice inside features/<FeatureName>/ following root-level modular architecture.
---

Scaffold a complete vertical feature slice for `${input:FeatureName}` inside `features/${input:FeatureName}/` following `.github/copilot-instructions.md` and `.github/instructions/backend.instructions.md`.

Create the following files (using arrow functions and `import type` throughout):

1. `features/${input:FeatureName}/schemas/${input:FeatureName}.schema.ts`: Zod v4 schemas using `safeParse` and `z.flattenError`, plus inferred TypeScript types.
2. `features/${input:FeatureName}/services/${input:FeatureName}.service.ts`: Pure database/business logic importing `@/lib/prisma` with zero Next.js request APIs.
3. `features/${input:FeatureName}/actions/${input:FeatureName}.action.ts`: Server Actions returning `ActionResponse<T>` from `@/types/action-response`.
4. `features/${input:FeatureName}/components/`: Initial server/client UI components in `PascalCase.tsx`.

Before finishing, run `npx tsc --noEmit` to verify zero type or `verbatimModuleSyntax` errors.
