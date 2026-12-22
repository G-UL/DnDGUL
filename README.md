# DnDGUL
Framework-independent drag-and-drop lists for Vanilla JavaScript, React and AngularJS, inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).

Status: planning / pre-implementation. No npm package or working demo yet.

## Development
Docker-first, not Docker-required. Planned commands (available after bootstrap): `docker compose up --build dev`, `docker compose exec dev npm run check`, `docker compose run --rm e2e`. Native alternative: `npm ci`, `npm run dev`, `npm run check`, `npm run test:e2e` after installing Playwright browsers.

## Design
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Proposed public API and package boundaries](docs/API-RFC.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

MIT. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
