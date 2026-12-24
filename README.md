# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Status: library builds and demo shells are available. The packages have no
public operations yet, and the demo pages do not implement drag and drop.

## Development
### Docker Compose

Start the development service from the repository root with Docker running.

```sh
docker compose up --build dev
```

When Vite is ready, open [the local examples](http://127.0.0.1:5173/).
Edit files on the host. In a second terminal, run the shared checks, then
stop the service when you finish.

```sh
docker compose exec dev npm run check
docker compose down
```

The non-root service mounts the checkout at `/workspace`. Docker volumes
keep Linux dependencies separate from host dependencies at the root and
in each workspace. Each start runs `npm ci` using a persistent npm cache.
After a lockfile change, run `docker compose restart dev` to refresh the
installed packages. Rebuild after changing the Dockerfile.

`npm run check` runs lint, formatting checks, type checks, unit tests and
builds. Run browser tests separately from the repository root.

```sh
docker compose run --build --rm e2e
```

This command works with the development service stopped. Use `--build`
to include your current files. The image contains Playwright 1.66.1 and
its browsers. The container builds the examples and runs `npm run test:e2e`
as a non-root user. The preview stays inside the container. No local Node
or browser installation is required. Results appear in the terminal and
`--rm` removes the container, including its test files, on exit.

### Native development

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
blank lines and joins some split declarations. See `.prettierignore` for the
hand-formatted tests, Playwright configuration and package checker. The scripts leave JSON
and Markdown untouched.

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

### Native browser tests

After `npm ci`, install the browsers for Playwright 1.66.1 and run the suite.

```sh
npx playwright install chromium firefox webkit
npm run test:e2e
```

Playwright builds the examples and starts a temporary Vite preview on
`127.0.0.1:4173`. Keep that port free. Each browser checks navigation from
the index to each adapter page and back. Import `test` and `expect` from
`./fixtures` in `tests/e2e/` so Firefox on macOS uses an isolated temporary
home during the run. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768).

### Continuous integration

The [CI workflow](.github/workflows/ci.yml) targets pull requests into
`main`, pushes to `main` and manual runs. Both jobs require a public
repository and use standard Ubuntu runners. One runs `npm ci`, `npm run check`
and `node tools/check-pack.mjs` to verify the built files and license notices
in each npm package dry run. The other runs the Docker browser suite.
Neither job publishes or deploys anything.

## Design
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed public API and package boundaries](docs/API-RFC.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
