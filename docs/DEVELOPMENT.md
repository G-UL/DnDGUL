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
Only the five libraries are configured for public npm distribution. Each demo depends on its matching adapter.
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
To check one workspace, run `npm run typecheck -w @g-ul/dnd-core`, for example.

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
`tests/unit/dom/`, `tests/unit/vanilla/`, `tests/unit/react/` and
`tests/unit/angularjs/` use the browser
test TypeScript configuration for DOM types while still running in Node.
Core tests retain ES2022-only globals.

Run `npm run dev` and open the local URL printed by Vite. The index links to
[Vanilla JS](http://127.0.0.1:5173/vanilla/),
[React](http://127.0.0.1:5173/react/) and
[AngularJS](http://127.0.0.1:5173/angularjs/). In any simple list demo, drag A2 before B1 or
use the arrow buttons. Reset restores both lists.

Open a nested demo in [Vanilla JS](http://127.0.0.1:5173/vanilla/nested.html),
[React](http://127.0.0.1:5173/react/nested.html) or
[AngularJS](http://127.0.0.1:5173/angularjs/nested.html). Drag Item 13
before Item 2 and change its number to 77. The selected item should update
in Container 1, leaving its old column empty. To move it back, choose
**Container 3 · Left** under **Destination** and press **Move**.

Stop the server with Ctrl+C.

### AngularJS workspace

For local npm installation and a complete two-list board using custom data,
see the [AngularJS guide](ANGULARJS.md).

The [AngularJS simple list demo](../examples/angularjs/src/main.ts) uses
strict dependency injection and the same cards as Vanilla JS and React.
AngularJS renders the lists with `ng-repeat` and tracks each card by ID.
The [nested demo](../examples/angularjs/nested.html) uses a recursive
`ng-include` template for child columns. Selecting a container excludes
its own columns and all descendants from the destination menu.

The example installs `angular` 1.8.3 directly. The adapter declares it as
a peer so an existing application supplies its own instance. Both workspaces
use `@types/angular` 1.8.10 for development. npm may hoist these packages
to the root during a workspace install.

Call `registerDnd` before bootstrapping your application. It uses the
AngularJS instance you pass in and returns the module name `dndgul`.

```ts
import angular from "angular";
import {registerDnd} from "@g-ul/dnd-angularjs";

const app = angular.module("preview", [registerDnd(angular)]);
```

Repeated calls reuse the same module. If another module already owns the
name `dndgul`, registration throws and leaves that module intact.

Use `dnd-list` on a drop target and `dnd-draggable` on each row. Give the
list and its rows the same controller and list ID. These attributes take
AngularJS expressions. Use `card.id` directly to preserve numeric IDs.

```html
<ul dnd-controller="vm.controller" dnd-list="list.id">
    <li ng-repeat="card in list.items track by card.id"
        dnd-controller="vm.controller"
        dnd-list-id="list.id"
        dnd-draggable="card.id">
        <span ng-bind="card.title"></span>
    </li>
</ul>
```

Lists use vertical hit testing by default. For a horizontal layout, add
`dnd-orientation="'horizontal'"` to the list or bind an expression such as
`dnd-orientation="list.axis"`. The application controls the layout with CSS.

Create one controller on the board scope for all lists that exchange items.
For example, inside a controller with an injected `$scope`, a board model
and a view model named `vm`, use the AngularJS adapter's helper.

```ts
import {createDndController} from "@g-ul/dnd-angularjs";

vm.controller = createDndController($scope, {
    model,
    getSnapshot: () => vm.lists,
    onCommit: ({next}) => {
        vm.lists = next;
    }
});
```

The helper accepts the same options as `createController` from `@g-ul/dnd-dom`.
Start, custom preview, commit and end callbacks run synchronously. The helper
requests a digest with `$evalAsync()` after each callback so AngularJS renders
the changes. Assign the new lists in `onCommit` before returning. No manual
`$apply()` is needed.

Both directives release the previous binding when their inputs change or
AngularJS destroys the element or its scope. Destroying the board scope
disposes the controller. Call `vm.controller.dispose()` to release it earlier.

Run the adapter and demo checks from the repository root. The browser
filter matches the AngularJS lifecycle tests and the AngularJS cases in
the shared simple, nested and transfer suites.

```sh
npm test -- tests/unit/angularjs
docker compose run --build --rm e2e npm run test:e2e -- --grep angularjs
```

[AngularJS support ended in January 2022](https://docs.angularjs.org/).
`npm audit` reports high-severity issues in `angular` with no available fix.
Keep this preview local and use trusted fixtures only. The React and
Vanilla JS examples do not load AngularJS.

### Transfer lists

Open [Vanilla JS](http://127.0.0.1:5173/vanilla/transfer.html),
[React](http://127.0.0.1:5173/react/transfer.html) or
[AngularJS](http://127.0.0.1:5173/angularjs/transfer.html). Each starts with
five cards in Available and five in Selected. Drag a card to reorder it or
move it between lists. To transfer one card by keyboard, focus its arrow
and press Enter. Focus follows the card.

**Add All** appends Available to Selected in the current order. **Remove All**
moves cards in the opposite direction. Each batch counts as one move.
Reset restores both lists and clears the move count.

#### Search and selection

| Action | Result |
| --- | --- |
| Click a card or press Space on its checkbox | Toggle its check. Each list has its own count. |
| Click Add or Remove | Append visible checked cards in their current list order. |
| Click Add All or Remove All | Append the whole source list. During a search, the button shows the number of matches and moves only those matches. |
| Drag a checked card | Move all visible checked cards in that list together, in list order. |
| Drag an unchecked card or click a card’s arrow | Move that card alone. |
| Press Escape during a drag | Cancel the move and keep the order and checks. |
| Reset | Restore both lists and clear searches, checks and the move count. |

Search either list by ID or title. Clearing the search reveals hidden
checks. Reordering keeps checks. Crossing between lists clears checks on
the moved cards only.

**Try a filtered drop.** Search Selected for `B2`. Drag A1 onto the lower
half of B2. The count becomes **1 of 6** because A1 does not match the
search. Clear the search to see B1, B2, A1, B3, B4, B5. If the destination
has no matches, dropping there appends after all hidden cards.

The [Vanilla JS](../examples/vanilla/src/transfer.ts),
[React](../examples/react/src/transfer.tsx) and
[AngularJS](../examples/angularjs/src/transfer.ts) demos use the same
[transfer helpers](../examples/shared/src/transfer.ts). They keep the full
lists in application state and give the drag adapter the visible rows.
`resolveTransferDrop` maps the visible insertion position back to the full
list before committing. Saving the filtered rows directly would lose hidden cards.

### Build outputs

`npm run build` runs three steps with Vite 8.4.5 and TypeScript.

- `npm run build:libs` builds core, DOM and then the adapters. Each package's
  `dist/` contains the ESM entry, declarations and license notices.
- `npm run build:examples` builds the example pages in `examples/dist/`.
  Vite resolves workspace imports to source so the examples and browser
  tests can run without a previous library build.

- `npm run build:website` builds only the [React website demos](REACT.md#embed-the-live-demos)
  in `examples/react/dist/`. The browser tests rebuild both demo outputs.
- Separately, `npm run pack:release` builds and checks the five libraries
  and writes their npm archives to `dist/packages/`.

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

The [transfer suite](../tests/e2e/transfer.spec.ts) checks bulk moves, empty
lists, keyboard focus, selection, filtered drops, group drags and retrying
after cancellation across all three adapters.
To run only these checks in Docker, use the following command from the root.

```sh
docker compose run --build --rm e2e npm run test:e2e -- tests/e2e/transfer.spec.ts
```

For native development, run `npm run test:e2e -- tests/e2e/transfer.spec.ts`.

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
