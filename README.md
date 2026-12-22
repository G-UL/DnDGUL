# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Status: npm workspaces initialized. No published package or working demo yet.

## Development
Use Node.js 26.15.1 LTS and npm 11.21.3. From the repository root, run

```sh
npm ci
npm ls --workspaces --all
npm run typecheck
```

One lockfile covers five library workspaces in `packages/` and three demo
workspaces in `examples/`. All are private during bootstrap. Each demo
depends on its matching adapter.

TypeScript 7.1.2 checks each workspace's `src/` directory and the compile-time
checks in `tests/types/` without emitting files. Core uses ES2022 types only.
Browser workspaces include DOM types, and both React workspaces enable JSX.
To check one workspace, run `npm run typecheck -w @dndgul/core`, for example.

Docker Compose will be the recommended development environment, with native
Node.js as an alternative. Docker services, build scripts and runtime tests
are still planned.

## Design
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed public API and package boundaries](docs/API-RFC.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
