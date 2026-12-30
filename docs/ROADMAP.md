# Roadmap
The [release plan](RELEASES.md) defines current scope. v0.1.0 includes Simple,
Nested and Transfer through Step 6.4. v0.2.0 picks up the saved Types and
Advanced work, then starts new implementation at Step 6.7.

## Original phase plan

1. **Bootstrap complete locally.** Workspaces, pinned tooling, Docker, [CI](../.github/workflows/ci.yml), [development guide](DEVELOPMENT.md), [API proposal](API-RFC.md) and [upstream inventory](FEATURE-INVENTORY.md) are in place. The smoke tests cover the Node environment and demo navigation. Both jobs passed in the [first GitHub-hosted run](https://github.com/G-UL/DnDGUL/actions/runs/51499954001).
2. Core (Dec 22–24): test-first transaction planner, nested cycles, copy, batch, restrictions and selection regressions.
3. DOM + Vanilla (Dec 25–26): native events, hit testing, cleanup, basic and nested demos.
4. React (Dec 27–28): controlled bindings, StrictMode cleanup and reusable React demos in `examples/react` using the shared fixtures.
5. **AngularJS complete locally.** The [legacy adapter](ANGULARJS.md) has
   digest and teardown coverage. Simple, nested and transfer demos run the
   shared browser scenarios in Chromium, Firefox and WebKit.
6. Integration (Dec 31–Jan 1): [Step 6.1 review and remaining work](PHASE-6.md)
   for the five demo scenarios, browser matrix, security and parity gaps.
7. Docs / MVP (Jan 2–3): API docs, migration guide, package dry-run and React live demo integration for the maintainer's personal website. Verify the website locally with the packaged React adapter. Track any pending integration separately from library readiness. Publishing and deployment require owner approval.

If time is limited, prioritize correct single-item and nested moves across all three adapters; label missing features, especially multi/copy and full parity, rather than claim completion. Later: keyboard/touch, auto-scroll, external/link parity, additional frameworks.
