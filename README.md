# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Status: library builds and demo shells are available. The packages have no
public operations yet, and the demo pages do not implement drag and drop.

## Development
Use Node.js 26.15.1 LTS and npm 11.21.3. From the repository root, run

```sh
npm ci
npm ls --workspaces --all
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

One lockfile covers five library workspaces in `packages/`, three demo
workspaces in `examples/` and the private `tools/lint` workspace.
All are private during bootstrap. Each demo
depends on its matching adapter.

TypeScript 7.1.2 checks each workspace's `src/` directory and the compile-time
checks in `tests/types/` without emitting files. Core uses ES2022 types only.
Browser workspaces include DOM types, and both React workspaces enable JSX.
To check one workspace, run `npm run typecheck -w @dndgul/core`, for example.

ESLint checks JavaScript and TypeScript, including the compile-time tests.
The lint workspace uses TypeScript 6.0.3 because typescript-eslint 8.77.0
requires a version below 6.1. The root override keeps its helper
`ts-api-utils` on the same compiler API. Revisit both pins when the parser
supports TypeScript 7.

Run `npm run format:check` to preview which files need formatting and
`npm run format` to rewrite JavaScript and TypeScript. Prettier uses tabs,
double quotes, semicolons and compact object braces. It collapses consecutive
blank lines and joins some split declarations. The hand-formatted files in
`tests/types/` and `tests/unit/environment.test.ts` are excluded from Prettier.
The scripts leave JSON and Markdown
untouched.

Vitest runs `tests/unit/**/*.test.ts` once in Node.js with `npm test`.
The first smoke test verifies that browser globals are absent. The root
type check also checks the Vitest configuration and unit tests separately
so Node types stay out of the library workspaces.

Run `npm run dev` and open the local URL printed by Vite. The index links to
`/vanilla/`, `/react/` and `/angularjs/`. These are static placeholders for
the three adapters. Stop the server with Ctrl+C.

`npm run build` runs two steps with Vite 8.4.5 and TypeScript.

- `npm run build:libs` builds core, DOM and then the adapters. Each package's
  `dist/` contains the ESM entry, declarations and license notices.
- `npm run build:examples` builds the four pages in `examples/dist/`.

Docker Compose will be the recommended development environment, with native
Node.js as an alternative. Docker services and browser tests are still planned.

## Design
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed public API and package boundaries](docs/API-RFC.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
