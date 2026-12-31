# DnDGUL

> **Branch guide · `feat/integration`**
>
> This branch preserves the Types and Advanced demos for v0.2.0. Its
> library manifests are still private at `0.0.0`. Prepare v0.1.0 from
> [main](https://github.com/G-UL/DnDGUL/tree/main) using the
> [release checklist](https://github.com/G-UL/DnDGUL/blob/main/docs/RELEASES.md).

## Resume v0.2.0

Keep this branch as a backup. Create `feat/v0.2.0` from updated `main`
and cherry-pick only `93aa280` (Types) followed by `ebe2ef6` (Advanced).
This preserves the release packaging and dependency fixes on `main`.

Add both pages to `vite.website.config.mjs` and update the standalone
iframe test in `tests/e2e/examples.spec.ts` alongside the navigation.
Verify the five demos and the React-only build before starting Step 6.7,
which covers explicit removal and trash.

## Project overview

Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Core supports moving or copying ordered selections of items and containers through
[`planDrop`](docs/API-RFC.md). After starting Vite, choose a demo below.

| Demo | Vanilla JS | React | AngularJS |
| --- | --- | --- | --- |
| Reorder cards and move them between lists | [Simple lists](http://127.0.0.1:5173/vanilla/) | [Simple lists](http://127.0.0.1:5173/react/) | [Simple lists](http://127.0.0.1:5173/angularjs/) |
| Move containers and edit items after moving them | [Nested lists](http://127.0.0.1:5173/vanilla/nested.html) | [Nested lists](http://127.0.0.1:5173/react/nested.html) | [Nested lists](http://127.0.0.1:5173/angularjs/nested.html) |
| Move one card or transfer a whole list | [Transfer lists](http://127.0.0.1:5173/vanilla/transfer.html) | [Transfer lists](http://127.0.0.1:5173/react/transfer.html) | [Transfer lists](http://127.0.0.1:5173/angularjs/transfer.html) |
| Restrict moves by card type | [Types](http://127.0.0.1:5173/vanilla/types.html) | [Types](http://127.0.0.1:5173/react/types.html) | [Types](http://127.0.0.1:5173/angularjs/types.html) |
| Copy reusable templates into a page layout | [Advanced](http://127.0.0.1:5173/vanilla/advanced.html) | [Advanced](http://127.0.0.1:5173/react/advanced.html) | [Advanced](http://127.0.0.1:5173/angularjs/advanced.html) |

In [Advanced](examples/shared/src/advanced.ts), drag the same template
twice. Each copy gets a new ID. Drag a layout block to reorder it or hold
Alt (Option on Mac) to copy it. The Copy button appends a block, and Up
and Down change its position.

In [Types](examples/shared/src/types.ts), try moving task T1 into List B.
Note N1 can move within List A, and locked task T2 cannot be dragged.
The arrow buttons follow the same rules.

In all three transfer demos, search by ID or title and drag a checked card
to move the visible checked cards together. Use Add or Remove to append
those cards to the other list.
See [Transfer lists](docs/DEVELOPMENT.md#transfer-lists) for keyboard controls
and an example of dropping cards into a filtered list.

## Use React on your website

Follow the [React guide](docs/REACT.md) to install local npm archives,
connect your own data or embed the built live demos. The packages are
private until release.

## Try AngularJS locally

The [AngularJS guide](docs/ANGULARJS.md) shows how to install local archives,
connect your own data and move cards between two lists. AngularJS 1.8.3 is
end of life and has unresolved security advisories. Use trusted local fixtures.

## Quick start

From the repository root, start the Docker development service.

```sh
docker compose up --build dev
```

Open [the examples](http://127.0.0.1:5173/) when Vite is ready. In a second
terminal, run the quality checks and the separate browser suite.

```sh
docker compose exec dev npm run check
docker compose run --build --rm e2e
docker compose down
```

For native development, use Node.js 26.15.1 LTS and npm 11.21.3.
Run `npm ci` followed by `npm run dev`.

See the [development guide](docs/DEVELOPMENT.md) for package verification,
browser setup, troubleshooting and CI.

## Design
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed public API and package boundaries](docs/API-RFC.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
