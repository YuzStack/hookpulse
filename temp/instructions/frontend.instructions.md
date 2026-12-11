---
applyTo: 'app/**,features/**/components/**,components/**'
---

# Fronted & UI Rules

- **Component Syntax:** Define all components as arrow functions with explicit prop types (`const EventCard = ({ event }: EventCardProps) => { ... }`).
- **Server vs. Client:** Default to React Server Components (RSC). Push `'use client'` down to the smallest interactive leaf components (e.g., copy-URL button, replay trigger, JSON payload inspector).
- **Strict Type Boundaries:** Because `verbatimModuleSyntax: true` is active, use `import type` for all shared interfaces and Prisma types inside client components.
- **React 19 Forms:** Use `useRef<HTMLFormElement>(null)`, `FormData`, `useTransition`, and type submit handlers with `React.SubmitEvent<HTMLFormElement>`.
