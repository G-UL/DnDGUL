# DnDGUL

[![npm version](https://img.shields.io/npm/v/@g-ul/dnd-core.svg?label=npm)](https://www.npmjs.com/package/@g-ul/dnd-core)
[![CI](https://github.com/G-UL/DnDGUL/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/G-UL/DnDGUL/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Reorder cards, move nested lists and transfer multiple items in Vanilla JavaScript,
React or AngularJS. DnDGUL uses native HTML drag and drop. You keep your data
structure and decide how to render and save each change.

[Getting started](docs/USAGE.md) · [API reference](docs/API-RFC.md) · [v0.1.0 release](https://github.com/G-UL/DnDGUL/releases/tag/v0.1.0) · [Changelog](CHANGELOG.md)

## Install from npm

Choose one adapter in your application. Each includes TypeScript declarations
and installs the matching Core and DOM packages automatically.

| Application | Install | Guide |
| --- | --- | --- |
| Vanilla JavaScript | `npm install @g-ul/dnd-vanilla` | [Build a board with plain JavaScript](docs/VANILLA.md) |
| React `^19.3.1` | `npm install @g-ul/dnd-react` | [Connect React state and refs](docs/REACT.md) |
| Legacy AngularJS `1.8.3` | `npm install @g-ul/dnd-angularjs` | [Register the directives](docs/ANGULARJS.md) |

AngularJS is end of life and has unresolved security advisories. Keep the
legacy demo local and use trusted data.

## How it works

1. Give each list and item a stable ID. Keep all lists that can exchange items in one array.
2. Tell the adapter how to read IDs and items and how to return a list with new items.
3. Bind the rendered lists and rows. On an accepted drop, `onCommit({next})`
   gives you the entire updated array. Save it once, including both the source and destination.

For keyboard controls or other programmatic moves, install
[`@g-ul/dnd-core`](https://www.npmjs.com/package/@g-ul/dnd-core) directly
and use [`planDrop`](docs/USAGE.md#move-a-card-without-dragging).
For custom browser bindings, see [`@g-ul/dnd-dom`](docs/API-RFC.md#dom-controller-contracts).

## Run the demos locally

From a clone of this repository, run `docker compose up --build dev`.
With Node.js 26.15.1 and npm 11.21.3, you can also run `npm ci` and
`npm run dev`. Once Vite starts, open [the demo index](http://127.0.0.1:5173/).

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

To embed just the React demos, see [the standalone build guide](docs/REACT.md#embed-the-live-demos).

## Development

- [Development setup, tests and CI](docs/DEVELOPMENT.md)
- [Release plan](docs/RELEASES.md) and [npm publishing guide](docs/NPM-PUBLISHING.txt)
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Upstream feature inventory](docs/FEATURE-INVENTORY.md)
- [Roadmap](docs/ROADMAP.md)
- [Historical upstream review](docs/DnDGUL-Source-Review-English.md)
- [Contributor guide](CONTRIBUTING.md)

Inspired by [angular-drag-and-drop-lists](https://github.com/marceljuenemann/angular-drag-and-drop-lists).
Released under the MIT license. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).
