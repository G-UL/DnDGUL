# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

**v0.1.0 release candidate** includes Simple, Nested and Transfer for all
three adapters. [Install from local archives and see the v0.2.0 plan](docs/RELEASES.md).
For the homepage, `npm run build:website` produces a [React-only build](docs/REACT.md#embed-the-live-demos)
in `examples/react/dist/`.

The five npm libraries share the `@g-ul` scope. Choose the adapter for
your application from `@g-ul/dnd-vanilla`, `@g-ul/dnd-react` and
`@g-ul/dnd-angularjs`. Each adapter depends on `@g-ul/dnd-core` and
`@g-ul/dnd-dom`.

Core supports moving or copying ordered selections of items and containers through
[`planDrop`](docs/API-RFC.md). After starting Vite, choose a demo below.

| Demo | Vanilla JS | React | AngularJS |
| --- | --- | --- | --- |
| Reorder cards and move them between lists | [Simple lists](http://127.0.0.1:5173/vanilla/) | [Simple lists](http://127.0.0.1:5173/react/) | [Simple lists](http://127.0.0.1:5173/angularjs/) |
| Move containers and edit items after moving them | [Nested lists](http://127.0.0.1:5173/vanilla/nested.html) | [Nested lists](http://127.0.0.1:5173/react/nested.html) | [Nested lists](http://127.0.0.1:5173/angularjs/nested.html) |
| Move one card or transfer a whole list | [Transfer lists](http://127.0.0.1:5173/vanilla/transfer.html) | [Transfer lists](http://127.0.0.1:5173/react/transfer.html) | [Transfer lists](http://127.0.0.1:5173/angularjs/transfer.html) |

In all three transfer demos, search by ID or title and drag a checked card
to move the visible checked cards together. Use Add or Remove to append
those cards to the other list.
See [Transfer lists](docs/DEVELOPMENT.md#transfer-lists) for keyboard controls
and an example of dropping cards into a filtered list.

## Use React on your website

Follow the [React guide](docs/REACT.md) to install local npm archives,
connect your own data or embed the built live demos. Use the local archives until npm publication is confirmed.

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
