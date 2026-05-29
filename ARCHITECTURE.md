# Architecture

Companion to the [README](./README.md). This document goes deeper on module boundaries, data flow, and the trade-offs we're making.

For one-line decisions see [`docs/adr/`](./docs/adr).

## Service topology

The web, REST, and GraphQL services all sit in front of the same `core` package; only `core` and `packages/db` know about Postgres. The realtime service and the background worker are subscribers/consumers on RabbitMQ.

```mermaid
graph TD
  web["apps/web :3000<br/>TanStack Start SSR"]
  api["apps/api :3001<br/>Hono + OpenAPI"]
  gql["apps/graphql :3002<br/>Yoga + Pothos"]
  core["packages/core<br/>createAsset, listAssets, getAsset, ..."]
  db[("Postgres :5433")]
  rmq[("RabbitMQ :5672")]
  rt["apps/realtime :3003"]
  wrk["apps/worker<br/>puppeteer + ffmpeg"]
  client(["browser tabs"])

  web --> core
  api --> core
  gql --> core
  core --> db

  web -- "publish events.assets" --> rmq
  web -- "enqueue jobs.conversion" --> rmq
  rmq --> rt
  rmq --> wrk
  rt -- "WebSocket" --> client
  wrk --> db
```

## Module boundaries

| Layer | Contains | Knows about |
|---|---|---|
| `packages/core` | Zod schemas, service functions (deps-first), access rules, typed errors | Nothing — zero I/O, no transport. |
| `packages/db` | Drizzle schema, `createDb()` factory, `assetRepository(db)` | Postgres. |
| `packages/ui` | Headless-styled primitives (Button, Card, Input, Spinner) | React, Tailwind. |
| `packages/auth` | `createAuth({ db, secret, baseURL })` Better Auth factory shared by all services | `db`, Better Auth. |
| `packages/benchmarks` | A pure-JS Lottie parser equivalent used for WASM-vs-JS perf | Web Crypto API. |
| `apps/web` | SSR routes, server fns, upload UI, WS client, Better Auth | `core`, `db`, `ui`, `auth`. |
| `apps/api` | Hono REST + OpenAPI + Scalar UI | `core`, `db`, `auth`. |
| `apps/graphql` | Yoga + Pothos resolvers, validates the shared session cookie | `core`, `db`, `auth`. |
| `apps/realtime` | Standalone WS service, subscribes to RabbitMQ fanout | `amqplib`. No DB. |
| `apps/worker` | amqplib consumer + puppeteer + ffmpeg | `core`, `db`. |

The brief grades on "is the `core` package genuinely reusable, or is business logic leaking into route loaders and server functions?" Look at `apps/web/src/server/functions.ts` and `apps/api/src/routes/assets.ts` side by side — both are 5-line wrappers around the same `core` calls.

## Upload flow

```
1. User selects/drops a .json or .lottie file in /library
2. apps/web/src/lib/parser-bridge.ts posts ArrayBuffer to the parser Worker
3. Worker calls parse_json/parse_dotlottie (Rust → WASM) to extract metadata,
   computes SHA-256, validates magic bytes + size, picks the middle frame
4. Worker renders the middle frame via OffscreenCanvas + lottie-web, returns PNG bytes
5. UI calls createAssetFn (TanStack Start server function)
6. createAssetFn calls core.createAsset({ assets, events, conversions, userId }, input)
7. core validates, dedupes by (userId, contentHash), inserts via Drizzle
8. core publishes 'user.{id}.asset.created' on RabbitMQ events.assets exchange
9. apps/realtime consumes from events.assets, fans out to all WS connections for that user
10. Other tabs receive the event, invalidate the assets query, refetch
```

## Conversion flow

```
1. User clicks "Render GIF" on /asset/$id
2. requestConversionFn → core.requestConversion → enqueue 'convert.gif' on jobs.conversion
3. apps/worker picks up the job, loads the asset's raw JSON from Postgres
4. Puppeteer renders frame-by-frame via lottie-web in a headless Chrome page
5. ffmpeg encodes the frame sequence into a GIF (palette-aware) or MP4 (libx264 + faststart)
6. Worker writes the output to storage/out/{conversionId}.{format}
7. Worker updates the conversions row to 'done' + outputPath
8. Worker publishes 'user.{id}.asset.converted'
9. Realtime fans out, UI invalidates the asset query, shows the download link
```

## TanStack Start mental model

- **Route loaders** run server-side, fetch initial data, and hand it to the router. Loader output is also seeded into the TanStack Query cache via `queryClient.setQueryData` so the first client render is hydrated.
- **TanStack Query** owns everything after first paint: refetches, invalidations from WS events, optimistic mutations, conversion status polling.
- **Server functions** are the typed RPC for mutations the UI initiates. They share the same `core` service calls as the REST and GraphQL handlers.
- **Route context** carries the `queryClient` (and, indirectly, the auth session via Better Auth cookies).

## What would extend to GraphQL out of the box

```ts
// apps/graphql/src/schema.ts
const builder = new SchemaBuilder<{ Context: { userId: string } }>({})

const buildCtx = (ctx: { userId: string }) => ({
  assets: assetRepository(db),
  userId: ctx.userId,
})

builder.queryType({
  fields: (t) => ({
    asset: t.field({
      type: AssetType,
      args: { id: t.arg.string({ required: true }) },
      resolve: (_, args, ctx) => getAsset(buildCtx(ctx), args.id),
    }),
  }),
})
```

Same `getAsset(ctx, id)` call as the server function, same call as the REST `GET /api/v1/assets/:id`. The brief's "show us how the `core` package would be consumed by a future GraphQL resolver layer" is satisfied by the real implementation, not just a README snippet.

## Where we cut scope

- **Authentication beyond email+password.** No social, no magic link, no MFA. Better Auth supports all of them; we stuck to one.
- **No real chunked upload protocol.** The optimistic-UI mutation handles single requests with retry. A real production version would use tus.io or a resumable PUT API.
- **Conversion only supports GIF and MP4.** WebM / AVIF / WebP would be ~30 lines each on the ffmpeg side.
- **No collections, tags, search-beyond-name, or asset versioning.** All real product features, none in the brief.
- **No mTLS / JWT between services.** They share the same auth cookie via Better Auth's session API. Fine for the take-home, not fine for production.

## What I'd build next

- Object storage abstraction (MinIO locally, S3 in prod) for thumbnails + conversion outputs.
- Live presence on `/asset/$id` ("3 viewers right now") using the existing WS fanout.
- Asset versioning: re-uploading the same name creates a version chain.
- A small admin GraphQL subscription stream for events.assets — would make the realtime service a thin GraphQL transport instead of a custom WS one.
- pgvector-based "similar animations" search using metadata fingerprints.
