# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Core supports moving or copying ordered selections of items and containers through
[`planDrop`](docs/API-RFC.md). Try reordering cards and moving them between
lists in the [React demo](http://127.0.0.1:5173/react/) or the
[Vanilla JS demo](http://127.0.0.1:5173/vanilla/) after starting Vite.
The nested demos for [React](http://127.0.0.1:5173/react/nested.html) and
[Vanilla JS](http://127.0.0.1:5173/vanilla/nested.html) let you move
whole containers and edit items after moving them.
In the [Vanilla JS transfer demo](http://127.0.0.1:5173/vanilla/transfer.html),
drag a card, check several cards to move them together or use Add All and Remove All.
The [React transfer demo](http://127.0.0.1:5173/react/transfer.html) moves
one card, checked cards or a whole list between Available and Selected.
Search either side by ID or title, then drag any checked card to move
the visible checked cards in its list together.
The AngularJS page is still a placeholder.

## Use React on your website

Follow the [React guide](docs/REACT.md) to install local npm archives,
connect your own data or embed the built live demos. The packages are
private until release.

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
