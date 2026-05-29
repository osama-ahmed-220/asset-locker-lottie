# ADR 0003: WebSockets over BroadcastChannel / SSE

## Context

The brief asks for cross-tab updates: "when a new asset is uploaded in one browser tab, other open tabs of the same user see it appear without a page reload." It explicitly accepts BroadcastChannel, SSE, or WebSockets.

## Decision

Use **WebSockets** via a standalone `apps/realtime` service that subscribes to RabbitMQ and fans events out to connected clients per user.

## Consequences

- Cross-tab sync works the same way cross-device sync would later — there's only one transport.
- The realtime service is independently scalable. Multiple instances all subscribe to the same RabbitMQ fanout, so a connection on any instance receives every event for its user.
- Clients pay for one WebSocket per tab. We reconnect with exponential backoff and jitter.
- Costs: a long-lived connection per tab, the realtime service process, sticky-session considerations if we ever put the realtime service behind a non-affinity load balancer (avoidable by using a sticky LB or accepting reconnect storms).

## Alternatives considered

- **BroadcastChannel** — solves the literal requirement (same browser, same user, multiple tabs) with zero server cost. We rejected it because it locks scope to that one use case and offers no path to cross-device sync, collaboration, or external WS clients. Choosing it would have been the right call for a smaller product brief.
- **SSE** — perfect for one-way fanout, lighter than WS, but we'd still want a bidirectional channel for future presence/cursors/typing. Two migrations is one too many.
