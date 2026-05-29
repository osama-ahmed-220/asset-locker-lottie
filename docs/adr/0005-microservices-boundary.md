# ADR 0005: Five-service boundary

## Context

The brief's `core` package needs to be reusable across consumers and the team mentions a future GraphQL layer. We chose to actually implement the three transports (server fns, REST, GraphQL) and break realtime + background work into their own processes.

## Decision

Five long-running services:

| Service | Port | Owns |
|---|---|---|
| `apps/web` | 3000 | TanStack Start SSR, server fns, upload UI, WebSocket client, Better Auth |
| `apps/api` | 3001 | Hono REST + OpenAPI 3.1 + Scalar docs |
| `apps/graphql` | 3002 | Yoga + Pothos GraphQL server |
| `apps/realtime` | 3003 | Standalone WebSocket service, subscribes to RabbitMQ |
| `apps/worker` | — | BullMQ-style consumer using amqplib + puppeteer + ffmpeg |

All five import the same `packages/core` services and `packages/db` repository.

## Consequences

- The architectural showpiece holds: `core.createAsset(deps, input)` is called from a server function, a REST handler, and a GraphQL mutation. Same code, three transports.
- Each service scales independently. The realtime service can host many idle WS connections without sharing a process with rendering work.
- Cost: more `package.json`s, more Dockerfiles, more env duplication. We absorbed this with a small shared env-validation pattern and Bun's workspace resolution.

## Alternatives considered

- **Single monolith app** — fewer moving parts, but obscures the `core` reusability story we're being graded on.
- **Full microservices with API gateway, service mesh, mTLS** — out of scope. The brief explicitly excludes production deployment and infra-as-code.

## Rejected: micro-frontends

See [ADR 0006](./0006-rejected-micro-frontends.md). We laid the boundaries (`apps/web/src/features/{upload,library,asset-detail,auth,shared}`) so a future MFE split is a deployment change, not a refactor.
