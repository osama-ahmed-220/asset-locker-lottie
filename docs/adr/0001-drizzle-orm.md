# ADR 0001: Drizzle as the ORM

## Context

The brief explicitly forbids Prisma and recommends Drizzle, Kysely, or raw SQL. We need a layer that supports schema-first migrations, gives us end-to-end TypeScript inference, and stays out of the way when we want to drop down to SQL.

## Decision

Use **Drizzle ORM** with `drizzle-kit` for migrations and `postgres-js` as the driver.

## Consequences

- The schema (`packages/db/src/schema.ts`) is the single source of truth. `drizzle-kit push` reconciles the database.
- Repository functions (`packages/db/src/repository.ts`) are thin and typed end-to-end. Insert returning types feed straight into the API response types — no hand-written shape duplication.
- Drizzle's relational queries (`db.query.users.findFirst(...)`) give a Prisma-like ergonomic API for read paths.
- We pay for nothing: no codegen runtime, no migration engine binary, no ORM-shaped logging surface.

## Alternatives considered

- **Kysely** — strong second choice. A pure query builder with first-class typing. We picked Drizzle because its schema export composes more cleanly with the Zod schemas in `packages/core`, and the `relations` API saves a noticeable amount of join boilerplate at our scale.
- **Raw SQL via postgres-js** — would have worked, but we'd lose the typed `returning()` shape that drives the REST/GraphQL response types. The cost of Drizzle here is small enough not to justify it.
- **Prisma** — explicitly out per brief; would have added a runtime engine and a migrations workflow we don't need.
