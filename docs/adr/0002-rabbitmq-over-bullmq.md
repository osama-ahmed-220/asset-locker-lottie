# ADR 0002: RabbitMQ over BullMQ

## Context

We need to coordinate background work (GIF/MP4 conversion) and fan WebSocket events out to multiple realtime service instances. Two reasonable options:

- BullMQ on Redis — Node-only job queue, reuses the Redis we already have for sessions.
- RabbitMQ — full message broker, separate process, AMQP semantics.

## Decision

Use **RabbitMQ** for jobs, cross-service events, and WebSocket fanout. Keep Redis as the Better Auth session store only.

## Consequences

- One broker handles three concerns:
  - `events.assets` (topic exchange) for cross-service events.
  - `jobs.conversion` (direct exchange) for the conversion worker.
  - Per-user notification routing keys (`user.{id}.asset.*`) the realtime service binds queues to.
- The architecture is polyglot-ready: if we add a Python or Go consumer later (auto-tagging, analytics), AMQP is the obvious lingua franca.
- We pay the cost of running RabbitMQ in Docker Compose (Erlang VM, management UI on `:15672`) and writing a small `BrokerClient` wrapper around `amqplib`.

## Alternatives considered

- **BullMQ + Redis** — lighter, less code, but locks us into a Node-only world and doesn't generalize beyond job queues. Choosing it would have signaled "I optimized for today" rather than "I optimized for the platform rebuild the brief describes."
- **NATS / Kafka** — overkill at this scale and a steeper operational footprint.
