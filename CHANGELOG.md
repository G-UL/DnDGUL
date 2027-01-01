# Changelog

## 0.1.0 — 2026-12-31

### Added

- Five ES modules with TypeScript declarations. `@g-ul/dnd-core` handles list
  operations, `@g-ul/dnd-dom` handles native drag events, and `@g-ul/dnd-vanilla`,
  `@g-ul/dnd-react` and `@g-ul/dnd-angularjs` connect them to your application.
- Horizontal and vertical sorting, moves between lists, and nested containers.
  Moving a container preserves its children and their IDs.
- Atomic moves and copies for ordered selections. Applications supply a
  cloning policy to assign fresh IDs. If any item fails validation, the
  entire selection stays in place.
- Optional drag handles and no-drag zones for interactive controls.
- Drop restrictions by item type, source, target and effect, plus custom
  validation. Forbidden targets show no insertion marker. The controller
  checks permissions again at drop time.
- Simple, Nested and Transfer demos for all three adapters. Transfer supports
  search by ID or title, moving checked cards, and Add All and Remove All
  controls.
- A [React-only build](docs/REACT.md#embed-the-live-demos) for embedding
  the three demos on a website.

### Known limitations

- AngularJS 1.8.3 is end of life and has unresolved security advisories.
  Keep the [AngularJS demo](docs/ANGULARJS.md) local and use trusted data.
