# Asset Locker

A Lottie asset library. Upload a `.json` or `.lottie`, parse it client-side in a Rust/WASM Web Worker, store metadata in Postgres, browse a paginated grid, view detail pages with full metadata and a raw JSON viewer, and see realtime updates across tabs over WebSockets.

This is a take-home for LottieFiles. The architecture is a 5-service monorepo with one shared `core` package consumed by three transports: server functions, REST, and GraphQL.

---

## Run locally

Docker handles the runtime. One host prerequisite: a Rust toolchain to compile the WASM module (the Dockerfile assumes WASM is prebuilt; this avoids pulling a 274 MB `rust:1-alpine` image and a ~5-min in-container Rust build).

### One-time host setup

```bash
# Rust + wasm-pack (installs into ~/.cargo/bin)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh

# Build the WASM artifact into apps/web/src/wasm/
cd crates/lottie-parser && wasm-pack build --target web \
  --out-dir ../../apps/web/src/wasm --out-name lottie_parser
```

### Run it (production-style)

```bash
docker compose up --build
```

Builds all 5 app images plus the `migrate` one-shot, then runs them alongside Postgres / Redis / RabbitMQ. Each container is **self-contained**: it does its own `bun install --filter='@asset-locker/X'` so only that service's transitive deps end up in its `node_modules` — no shared `.bun/` store, no cross-service file dependency. `migrate` applies the Drizzle schema (`drizzle-kit push`) before web/api/graphql/worker start.

Open <http://localhost:3000>.

**Demo credentials:** `demo@asset-locker.local` / `demo-password-12345` (the web app seeds the user on first request).

Resulting image sizes (one example run):

| Service | Size |
|---|---|
| `asset-locker-realtime` | 174 MB |
| `asset-locker-migrate` | 321 MB |
| `asset-locker-api` | 470 MB |
| `asset-locker-graphql` | 477 MB |
| `asset-locker-web` | 571 MB |
| `asset-locker-worker` | 1.57 GB (chromium + ffmpeg dominate) |

### Hot reload (development)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

Source code is bind-mounted into bun-alpine containers; `vite dev` (web) and `bun --watch` (backends) pick up edits on the host immediately. WASM is built once into a named volume by the dev compose's `wasm-builder` one-shot (Rust container), so you don't even need the host Rust toolchain for the dev flow.

On first request the web app seeds a demo user; `apps/web/src/server.ts` awaits `seedDemoUser()` before the first response.

### Notable Docker-build choices

- **`bun install --filter` per service.** Each container installs only its own workspace's transitive dependencies, so containers stay independent (assessment's *shared core in source* requirement is satisfied by `packages/core`; deployment artifacts don't share filesystem).
- **WASM is prebuilt on host.** The Dockerfile doesn't pull `rust:1-alpine` (it stalls on some networks during fs layer download). One-time `wasm-pack build` on host is fast and produces the same artifact.
- **Worker uses `chromium-swiftshader`.** Alpine's `chromium` pulls in `mesa` which fails extraction on Docker Desktop's overlay FS (`pipe_msm.so: I/O error`). The swiftshader variant is software-rendered, ships without mesa, and is fine for headless puppeteer rendering.
- **Worker uses system `ffmpeg`** (`/usr/bin/ffmpeg` from `apk add ffmpeg`) instead of `@ffmpeg-installer/ffmpeg`. The installer package only has the host-platform binary on disk; the system binary is always the right architecture.

### Bun/wasm-pack-free build (no Docker)

```bash
bun run build                # WASM + every app (vite build for web, bun build for services)
bun --cwd apps/web start     # serves the built SSR bundle + static client assets on :3000
```

`apps/web/prod-server.ts` is a small Bun server that serves the `dist/client` assets and falls through to the SSR handler in `dist/server`. The four backend services run from their `dist/index.js`. The full e2e suite also runs against this production build via `E2E_PROD=1 bun run test:e2e`.

> Note: Better Auth is externalized from the web SSR bundle (`ssr.external` in `vite.config.ts`). Bundling it deduped its Zod to a copy missing `.meta()` and crashed the built server.

---

## Services

| Service | Port | Role |
|---|---|---|
| `apps/web` | 3000 | TanStack Start: SSR routes, server fns, upload UI, WebSocket client, Better Auth |
| `apps/api` | 3001 | Hono REST `/api/v1/*` with an OpenAPI 3.1 spec and Scalar docs at `/api/v1/docs` |
| `apps/graphql` | 3002 | Yoga + Pothos GraphQL server |
| `apps/realtime` | 3003 | Standalone WebSocket service, subscribes to RabbitMQ fanout |
| `apps/worker` | n/a | Background job consumer: puppeteer + ffmpeg for GIF/MP4 conversion |
| Postgres | 5433 | data |
| Redis | 6380 | session store (Better Auth) |
| RabbitMQ | 5672 / 15672 | broker for jobs, events, and fanout, plus a management UI |

> Host ports 5433 and 6380 (not 5432/6379) avoid colliding with locally-running databases. Container-side ports stay at the defaults.

## Packages

- `packages/core`: business logic, schemas, services, access rules. **Zero I/O.** Consumed by all transports.
- `packages/db`: Drizzle schema, `createDb()` factory, and the `assetRepository(db)` that implements the repository interface from `core`.
- `packages/ui`: shared UI primitives (`Button`, `Card`, `Input`, `Spinner`).
- `packages/auth`: a `createAuth({ db, secret, baseURL })` factory wrapping Better Auth. One definition shared by `web`, `api`, and `graphql`, so a session cookie minted by any service validates in all of them.
- `packages/benchmarks`: a pure-JS Lottie parser used to benchmark against the WASM crate.

## Crate

`crates/lottie-parser` is the Rust crate that compiles to WASM via `wasm-pack`. It parses Lottie JSON and `.lottie` zips, enforces strict validation (magic bytes, size cap, structural checks), computes SHA-256, and picks the middle frame.

---

## Architecture decisions

### What I'd do differently with more time

- **Object storage abstraction.** Thumbnails and conversion outputs land on local disk under `storage/`. I'd extract a `Storage` interface in `packages/core` with a MinIO/S3 implementation behind it.
- **Real chunked + resumable upload.** The optimistic mutation handles single-shot uploads with retry-on-failure. A production version would use a tus-style resumable PUT and a server-side chunk assembler.
- **Live presence on `/asset/$id`.** The WebSocket fanout already supports it; I'd add a `subscribe(asset:viewing)` payload and a small presence avatar component.
- **Asset versioning.** Re-uploading the same file by name would create a version chain. A second `assets_versions` table and a `previousVersionId` field.
- **Service-to-service auth.** Today `apps/api` and `apps/graphql` validate the same Better Auth session cookie. With more time I'd issue short-lived JWTs at the edge and validate them downstream.

### TanStack Start mental model

The boundary I held:

| Surface | What lives there | Example |
|---|---|---|
| **Route loaders** | Initial server-side fetch, seeded into the Query cache via `setQueryData` so the client picks up without a refetch. | `library.tsx`'s `loader` calls `loadLibraryFn` and seeds `queryKeys.assetsList(24, null)`. |
| **TanStack Query** | Anything post-hydration: pagination via `useInfiniteQuery`, refetches, invalidations triggered by WS events, mutation state. | `library.tsx`'s `useInfiniteQuery` continues where the loader stopped. |
| **Server functions** | Type-safe RPC for mutations the UI initiates. Thin wrappers that call `core` services with a request-scoped `ServiceContext`. | `apps/web/src/server/functions.ts`: `createAssetFn`, `deleteAssetFn`, `requestConversionFn`. |
| **API file routes** | `/api/auth/$` for Better Auth and `/api/v1/*` REST as an additional `core` consumer. | `apps/web/src/routes/api/v1/assets.ts`. |
| **Route context** | The `QueryClient` (typed via `createRootRouteWithContext`). Session is read per-request via the `getSessionFn` server function in `beforeLoad`, so refreshes always see the latest cookie. | `apps/web/src/router.tsx`, `apps/web/src/routes/library.tsx`. |

The discipline: **loaders never set component state directly; they seed the Query cache.** The component re-reads via the same query key, so cache invalidation from a WebSocket event or a mutation `onSuccess` re-renders everything that listens.

### Why WebSockets for realtime

BroadcastChannel solves the literal brief ("other tabs of the same user") with zero server cost, but it locks scope to same-origin same-browser. SSE works for one-way fanout but needs another migration once we want bidirectional features. WebSockets via a dedicated `apps/realtime` service backed by RabbitMQ fanout generalize to:

- cross-device sync (browser → mobile)
- multi-user collaboration when auth lands properly
- presence, cursors, comments (all bidirectional)

The trade-off is a long-lived connection per tab, an extra service to operate, and sticky-session considerations behind a load balancer. Worth it because the `events.assets` topic exchange is the same surface a future GraphQL subscription would consume.

Full reasoning in [`docs/adr/0003-websockets-over-broadcastchannel.md`](./docs/adr/0003-websockets-over-broadcastchannel.md).

### How `core` extends to a GraphQL resolver layer

It already does. See `apps/graphql/src/schema.ts`:

```ts
const buildCtx = (ctx: { userId: string }) => ({
  assets: assetRepository(db),
  events: undefined,
  conversions: undefined,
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

This is the same `getAsset(ctx, id)` call shape used by the REST handler in `apps/api/src/routes/assets.ts` and the server function in `apps/web/src/server/functions.ts`. The `ServiceContext` interface ([`packages/core/src/services/context.ts`](./packages/core/src/services/context.ts)) is the seam: each consumer assembles its own context, then delegates to the same business-logic function. The brief asked to show this in the README; we shipped the actual implementation.

The contract test suite at [`packages/core/tests/contract.test.ts`](./packages/core/tests/contract.test.ts) exercises all three transport paths with the same fixtures and asserts equivalent outputs.

The GraphQL service authenticates the same Better Auth session cookie as the web app (via the shared `packages/auth`), so a cookie minted at `/api/auth/sign-up` on `apps/web` is accepted by `apps/graphql` against the shared Postgres session store. Unauthenticated queries are rejected with `code: UNAUTHENTICATED`.

### ORM choice: Drizzle

Picked **Drizzle** over Kysely and raw SQL for three reasons:

1. **End-to-end type inference.** `insert(...).returning()` infers the row shape, which feeds directly into the API response types. No hand-written DTO duplication.
2. **Schema-first with `drizzle-kit push`.** Fast iteration during development, real migrations via `drizzle-kit generate` when needed.
3. **Stays close to SQL.** No hidden query rewriting, no codegen runtime, no engine binary. What you write is roughly what's sent.

Kysely was a strong second; I would have picked it if I cared more about query-builder ergonomics than schema-as-code. Raw SQL would have lost the typed `returning()` shape that drives the API response types. Prisma was explicitly out per the brief.

Full reasoning in [`docs/adr/0001-drizzle-orm.md`](./docs/adr/0001-drizzle-orm.md).

---

## Where I cut scope

Things I deliberately did **not** ship:

| Cut | Why |
|---|---|
| Real chunked/resumable upload | The optimistic mutation handles retries-on-failure, which covers the failure modes the brief mentions. A real tus implementation is 2–3 hours not on the critical path. |
| Object storage | `storage/` on local disk is fine for a single-box demo. The interface lives in the worker code; a MinIO adapter would slot in cleanly. |
| Asset organization (tags, collections) | Outside the brief. Would have been UI scope without architectural payoff. |
| Mobile-first responsive design | Brief says "doesn't break" is fine. Tailwind defaults are mobile-tolerant. |
| Service-to-service mTLS | Brief excludes auth/authorization beyond a hardcoded user. |
| Hardcoded single user | I went the other direction and wired Better Auth with email+password and sessions in Postgres. The brief said "Hardcode a single user", so this is **above** scope. It's seeded on first request (see `apps/web/src/server.ts → seedDemoUser`); the cost was ~1h I judged worth spending because it made the cross-tab realtime path realistic. |

Things I **did** ship beyond the brief (worth knowing for evaluation):

- All 6 stretch goals: benchmarks, middle-frame thumbnail in worker, GIF/MP4 conversion, optimistic UI, stricter Rust validation, GraphQL layer.
- 8 ADRs documenting major decisions.
- Microservices split (4 backend services plus the worker). See [`docs/adr/0005-microservices-boundary.md`](./docs/adr/0005-microservices-boundary.md).
- Contract test suite proving the 3 transports are behaviorally equivalent.

This **does** exceed the brief's 8–12 hour envelope. The artifact is larger than the brief calls for. I'd rather show the full architecture you'd actually need at LottieFiles than a 12-hour MVP, and I'm flagging the trade-off here per the brief's "honest scoping is a signal we value" line.

---

## API surface

- **REST**: `apps/api` on `:3001`. Interactive docs at <http://localhost:3001/api/v1/docs> (Scalar UI). OpenAPI 3.1 spec at <http://localhost:3001/api/v1/openapi.json>.
- **GraphQL**: `apps/graphql` on `:3002`. `POST` <http://localhost:3002/graphql>.
- **Web app's own RPC**: server functions at `apps/web/src/server/functions.ts`, called from React components.

All three go through the same `core` service functions.

---

## Repo tour

- [`ARCHITECTURE.md`](./ARCHITECTURE.md): diagram, data flows, module boundaries, what comes next.
- [`BENCHMARKS.md`](./BENCHMARKS.md): WASM vs pure-JS parser methodology and honest take.
- [`docs/adr/`](./docs/adr): 8 architecture decision records.
- [`crates/lottie-parser`](./crates/lottie-parser): Rust source and `cargo test`.
- [`packages/core/tests`](./packages/core/tests): Vitest suite (36 tests covering schemas, services, access, contract).
- [`e2e/`](./e2e): Playwright suite (18 specs).
- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml): CI matrix.
