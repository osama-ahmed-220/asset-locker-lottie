# ADR 0004: Bun as the runtime and package manager

## Context

The brief mandates the TanStack ecosystem on the frontend and recommends Fastify/Hono for the REST surface — all Node-compatible. The runtime is open.

## Decision

Use **Bun** as the runtime, package manager, workspace tool, and Dockerfile base image (`oven/bun:1-alpine`). Vitest still runs `packages/core` tests because its richer matchers and watch ergonomics beat `bun test` for unit work.

## Consequences

- Native TypeScript execution (no transpile step for the API/GraphQL/realtime/worker services).
- Faster `bun install` (one I/O bound install across the whole monorepo in ~3.5 minutes vs ~6 minutes for pnpm at the same dependency count we benchmarked locally).
- Bun's workspace resolution handles `workspace:*` references in our packages.
- One Docker base across all five services.
- Risk: TanStack Start is Vinxi/Vite-based; we ensured the `bun` preset works (`server: { preset: 'bun' }` in `app.config.ts`).

## Alternatives considered

- **Node 22 + pnpm** — safest choice, what most teams ship today. Loses native TS, slightly slower install, two more tool versions to pin. Strong fallback if we hit a Bun-specific issue.
- **Deno** — first-class TS, but Node-API compatibility gaps still bite us with libraries like `puppeteer`, `lottie-web`, and `amqplib`.
