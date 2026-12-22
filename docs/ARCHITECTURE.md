# Architecture
## Decisions
TypeScript, npm workspaces, Vite library mode and demo builds, Vitest, Playwright, ESLint, Prettier, GitHub Actions, MIT. Docker Compose dev and e2e services. Package names proposed, availability unverified.

## Boundaries
- `packages/core` (@dndgul/core): pure generic TypeScript operations, no DOM or frameworks.
- `packages/dom` (@dndgul/dom): native HTML5 drag events, scoped session registry, hit testing, placeholder, cleanup; depends on core.
- `packages/vanilla`, `packages/react`, `packages/angularjs`: adapter bindings to shared DOM/core; framework owns rendering and data. React hooks with controlled state and cleanup; AngularJS directives with digest-safe updates and destroy cleanup; Vanilla explicit attach/update/dispose.
- `examples/{vanilla,react,angularjs}`, shared demo fixtures, `tests/e2e`, `docker/`, `docs/`.

## Data contract (proposed names; validate in bootstrap)
Stable item and list IDs, caller-provided accessors for arbitrary item shape and nested children. A drag session records source list, ordered item IDs, allowed effects and session ID. A drop intent records target list, insertion slot (before removal), effect. Pure planner validates current snapshot, normalizes same-list indices after removal, rejects cycles, and returns either a complete immutable next state/transaction or a typed rejection. Move preserves item identity; copy requires explicit clone/ID policy. No mutation during preview. Commit once at accepted drop, never remove on dragend. Revalidate stale sessions against current state. Selection belongs to caller and is ID-based. For multiple lists use a shared controller/store boundary, not independent asynchronous commits. Scope sessions to controller; nested targets resolve once. DOM markers must not disrupt framework-owned children. Cleanup idempotent on all terminal paths.

## Public API direction
Core exports typed operations and validation; DOM exposes registration/disposal and events; adapters expose ergonomic bindings. Do not promise exact names or signatures before a small API RFC and tests. AngularJS familiar directive naming where practical, no drop-in claim. ESM and declaration output; evaluate CJS only if needed. Package exports, peer dependencies, license inclusion and npm pack smoke tests required.

## Docker
`docker/dev.Dockerfile`, `docker/e2e.Dockerfile`, `compose.yaml`, `.dockerignore`. Pin supported Node LTS and npm, lockfile, and Playwright image matching installed Playwright version; record exact versions at bootstrap. Dev service uses bind-mounted source and isolated node_modules volume, non-root where practical, Vite host 0.0.0.0 with localhost-bound published port. Document volume refresh after lockfile changes and macOS polling only if needed. E2E service uses official Playwright image, runs tests against server started by Playwright or documented compose network endpoint. No privileged containers, Docker socket, secrets, databases or production server. Same npm scripts native and Docker. CI checks clean install, lint, typecheck, unit, build, browser tests and pack. Verify Docker and native paths before claiming support.
