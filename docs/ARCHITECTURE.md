# Architecture
## Decisions
TypeScript, npm workspaces, Vite library mode and demo builds, Vitest, Playwright, ESLint, Prettier, GitHub Actions, MIT. Docker Compose dev and e2e services. Package names proposed, availability unverified.

## Boundaries
- `packages/core` (@g-ul/dnd-core): pure generic TypeScript operations, no DOM or frameworks.
- `packages/dom` (@g-ul/dnd-dom): native HTML5 drag events, scoped session registry, hit testing, placeholder, cleanup; depends on core.
- `packages/vanilla`, `packages/react`, `packages/angularjs`: adapter bindings to shared DOM/core; framework owns rendering and data. React hooks with controlled state and cleanup; AngularJS directives with digest-safe updates and destroy cleanup; Vanilla explicit attach/update/dispose.
- `examples/{vanilla,react,angularjs}`, shared demo fixtures, `tests/e2e`, `docker/`, `docs/`.

## Data contract (proposed names; validate in bootstrap)
Stable item and list IDs, caller-provided accessors for arbitrary item shape and nested children. A drag session records source list, ordered item IDs, allowed effects and session ID. A drop intent records target list, insertion slot (before removal), effect. Pure planner validates current snapshot, normalizes same-list indices after removal, rejects cycles, and returns either a complete immutable next state/transaction or a typed rejection. Move preserves item identity; copy requires explicit clone/ID policy. No mutation during preview. Commit once at accepted drop, never remove on dragend. Revalidate stale sessions against current state. Selection belongs to caller and is ID-based. For multiple lists use a shared controller/store boundary, not independent asynchronous commits. Scope sessions to controller; nested targets resolve once. DOM markers must not disrupt framework-owned children. Cleanup idempotent on all terminal paths.

## Public API direction
Core exports typed operations and validation; DOM exposes registration/disposal and events; adapters expose ergonomic bindings. Do not promise exact names or signatures before a small API RFC and tests. AngularJS familiar directive naming where practical, no drop-in claim. ESM and declaration output; evaluate CJS only if needed. Package exports, peer dependencies, license inclusion and npm pack smoke tests required.

## Docker
The [development service](../compose.yaml) runs as the Node user with the
checkout mounted at `/workspace`. Each workspace and the root have isolated
dependency volumes. Vite listens on all interfaces inside the container and
publishes port 5173 only on host loopback.

The separate browser service builds a snapshot of the sources selected by
[its build context](../docker/e2e.Dockerfile.dockerignore). It runs as
`pwuser` with no host ports or source mounts. Playwright starts its own
preview server. Both images use Node.js 26.15.1 and npm 11.21.3. Keep the
official browser image aligned with `@playwright/test` 1.66.1 when upgrading.

See the [development guide](DEVELOPMENT.md) for commands and dependency
refresh instructions. Neither service needs privileged mode, the host Docker
socket, secrets, a database or a production server.
