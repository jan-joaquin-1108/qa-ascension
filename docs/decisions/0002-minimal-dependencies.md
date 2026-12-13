# 0002: Start with a minimal dependency set

Status: accepted (2026-12-13)

## Decision

Used now: React 19, Vite 8, TypeScript 7, Tailwind CSS 4, Zod 4, Dexie 4, vite-plugin-pwa 2, Vitest 5, React Testing Library, Cypress 16, fake-indexeddb (tests only).

Deferred from the preferred stack until there is a concrete need:

| Library | Why not yet | Revisit when |
|---|---|---|
| Zustand | One React context with a serialized write queue covers the current state (`src/app/store.tsx`). | Many screens need fine-grained subscriptions, or the store outgrows one file. |
| Motion | CSS keyframes and transitions cover the current effects and respect reduced motion. | Boss battles need choreographed or layout animations. |
| Howler.js | No audio yet. | Optional sound effects or music are added (Phase 5). |
| A router library | A 40-line hash router covers eight routes and static hosting. | Nested layouts or route data loading are needed. |

## Consequences

Smaller bundle and fewer upgrade chores. Each deferred library has a stated trigger, so adding one later is a deliberate choice.
