# ADR 0006: Rejected micro-frontends, kept the boundary

## Context

We evaluated whether to ship a Module Federation / micro-frontend setup for the web app.

## Decision

**Rejected** the runtime split, **adopted** the directory-level boundary.

The web app lives in `apps/web/src/features/{upload,library,asset-detail,auth,shared}` — each feature owns its routes, components, and Query keys, and only depends on `shared/`. If team size ever demanded it, those features can be extracted as Module Federation remotes without a code rewrite.

## Consequences

- Zero MFE infra cost today (no `vite-plugin-federation`, no remote-loading runtime, no shared-dependency hoisting tax).
- The decoupling discipline is enforced via convention and the `shared/` package boundary, not by a build step.
- If LottieFiles' team structure later demands independent deployments per feature, the migration is "add federation config + extract the feature's build."

## Why not now

Micro-frontends solve **multi-team independent deployment** and **runtime composition across stacks**. Neither applies to a 1-developer take-home, and the brief explicitly skips production deployment and CI/CD. Shipping MFE infra here would have cost time and signaled "I don't know when to stop" — the opposite of the brief's "honest scoping is a signal we value."
