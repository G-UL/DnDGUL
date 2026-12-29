# Development guide

Run commands from the repository root. Docker Compose provides the development
toolchain and a separate browser test image. Native development uses the same
npm scripts. Choose one environment at a time when building because the dev
container and host share the checkout and build outputs.

## Docker Compose

Start the development service from the repository root with Docker running.

```sh
docker compose up --build dev
```

When Vite is ready, open [the local examples](http://127.0.0.1:5173/).
Edit files on the host. In a second terminal, run the shared checks, then
stop the service when you finish.

```sh
docker compose exec dev npm run check
docker compose exec dev node tools/check-pack.mjs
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

## Native development

Use Node.js 26.15.1 LTS and npm 11.21.3. From the repository root, run

```sh
npm ci
npm ls --workspaces --all
npm run check
node tools/check-pack.mjs
```

One lockfile covers five library workspaces in `packages/`, three demo
workspaces in `examples/` and the private `tools/lint` workspace.
All workspaces are private. Each demo depends on its matching adapter.
Use the root lockfile for dependency updates and commit it with manifest changes.

## Focused checks

| Task | Command |
| --- | --- |
| Lint source and tests | `npm run lint` |
| Check formatting without rewriting files | `npm run format:check` |
| Check types across packages, demos and tests | `npm run typecheck` |
| Run unit tests once | `npm test` |
| Build libraries and demo pages | `npm run build` |
| Inspect package contents after a build | `node tools/check-pack.mjs` |

The package checker runs an npm dry run. Each library must include its
JavaScript entry, TypeScript declarations, license, attribution notice and
upstream license. Rebuild after source changes to avoid checking stale files.

## Tooling and boundaries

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
hand-formatted core files, tests, Playwright configuration and package checker. The
scripts leave JSON and Markdown untouched.

Vitest runs `tests/unit/**/*.test.ts` once in Node.js with `npm test`.
The first smoke test verifies that browser globals are absent. The root
type check also checks the Vitest configuration and unit tests separately
so Node types stay out of the library workspaces. Unit tests in
`tests/unit/dom/`, `tests/unit/vanilla/` and `tests/unit/react/` use the browser
test TypeScript configuration for DOM types while still running in Node.
Core tests retain ES2022-only globals.

Run `npm run dev` and open the local URL printed by Vite. The index links to
`/vanilla/`, `/react/` and `/angularjs/`. In the
[React demo](http://127.0.0.1:5173/react/) or the
[Vanilla JS demo](http://127.0.0.1:5173/vanilla/), drag A2 before B1 or
use the arrow buttons. Reset restores both lists. In either nested demo
([React](http://127.0.0.1:5173/react/nested.html) or
[Vanilla JS](http://127.0.0.1:5173/vanilla/nested.html)), drag Item 13
before Item 2 and change its number to 77. The selected item should update
in Container 1, leaving its old column empty.

In either transfer demo
([Vanilla JS](http://127.0.0.1:5173/vanilla/transfer.html) or
[React](http://127.0.0.1:5173/react/transfer.html)), click a card
or press Space on its checkbox. Add and Remove move the checked cards
in list order. Drag any checked card to move the visible checked cards in
its list together. Dragging an unchecked card or using an arrow moves one
card. Reordering keeps the checks. Transferring clears the moved cards’
checks. Press Escape to cancel a drag without changing the selection.

Search each list independently by card ID or title.
While filtering, Add and Remove act on visible checks, and Add All Matches
and Remove All Matches move every visible card on their respective sides.
Hidden checks return when you clear the search. Each batch counts as one
move. A destination search can hide incoming cards. Reset clears searches
and checks and restores the original lists. The AngularJS page is a placeholder. Stop the server with Ctrl+C.

`npm run build` runs two steps with Vite 8.4.5 and TypeScript.

- `npm run build:libs` builds core, DOM and then the adapters. Each package's
  `dist/` contains the ESM entry, declarations and license notices.
- `npm run build:examples` builds the example pages in `examples/dist/`.
  Vite resolves workspace imports to source so the examples and browser
  tests can run without a previous library build.

## Native browser tests

After `npm ci`, install the browsers for Playwright 1.66.1 and run the suite.

```sh
npx playwright install chromium firefox webkit
npm run test:e2e
```

Playwright builds the examples and starts a temporary Vite preview on
`127.0.0.1:4173`. Keep that port free. Each browser checks navigation from
the index to each adapter page and back. The shared [simple](../tests/e2e/simple.spec.ts)
and [nested](../tests/e2e/nested.spec.ts) suites run against Vanilla JS and React.
Together they cover first and last positions, cross-list moves, empty columns, reset,
keyboard controls, moving containers and editing a moved item. They also check
that Escape, releasing outside the lists and dropping a container into its
own descendant leave the board unchanged and remove the preview.

Import `test` and `expect` from
`./fixtures` in `tests/e2e/` so Firefox on macOS uses an isolated temporary
home during the run. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768).

## Troubleshooting

- If the dev server cannot bind port 5173, stop the other server or run the
  native command `npm run dev -- --port 5174`. Use the URL Vite prints.
- If native Playwright reports a missing browser, rerun its install command
  after updating the lockfile. Docker users can rebuild the browser image.
- If a browser test fails, try one browser with
  `npm run test:e2e -- --project=firefox` and inspect `test-results/` locally.
- When adding a workspace, review the dependency mounts in
  [compose.yaml](../compose.yaml) and the [browser image build context](../docker/e2e.Dockerfile.dockerignore).
  Keep host dependencies out of Linux containers.

## Continuous integration

The [CI workflow](../.github/workflows/ci.yml) targets pull requests into
`main`, pushes to `main` and manual runs. Both jobs require a public
repository and use standard Ubuntu runners. One runs `npm ci`, `npm run check`
and `node tools/check-pack.mjs` to verify the built files and license notices
in each npm package dry run. The other runs the Docker browser suite.
Neither job publishes or deploys anything.
