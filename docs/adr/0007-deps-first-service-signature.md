# ADR 0007: Deps-first service signature

## Context

The `core` package must be importable from server functions (Node-ish), a REST handler (Hono on Bun), and a GraphQL resolver (Yoga + Pothos). It must not assume any one runtime, framework, or DI container.

## Decision

Every service function takes a `ServiceContext` as its first argument:

```ts
export interface ServiceContext {
  assets: AssetRepository
  events?: EventBus
  conversions?: ConversionQueue
  userId: string
}

export const createAsset = async (ctx: ServiceContext, input: AssetInput): Promise<Asset> => { ... }
```

The repository is an interface defined in `packages/core`; the Drizzle implementation lives in `packages/db/src/repository.ts`. Each consumer assembles a `ServiceContext` from its own request, then calls into `core`.

## Consequences

- `core` has zero I/O dependencies. It can be tested with an in-memory repo (`packages/core/tests/memory-repo.ts`) without spinning up Postgres.
- A future GraphQL resolver looks identical to a REST handler at the boundary:
  ```ts
  resolve: (_, args, ctx) => createAsset({ assets, userId: ctx.userId }, args.input)
  ```
- We pay a small explicitness tax (passing `ctx` everywhere) for free portability.

## Alternatives considered

- **Class-based services with constructor DI** — would have worked, but JavaScript modules + functions are simpler and more idiomatic for the language. No need for an InversifyJS-style container at this scale.
- **Async-local-storage based context** — magical, runtime-tied, and harder to test. Avoided.
