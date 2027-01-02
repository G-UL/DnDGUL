# Release plan

## v0.1.0 · Published

[GitHub Release](https://github.com/G-UL/DnDGUL/releases/tag/v0.1.0) ·
[Changelog](../CHANGELOG.md) · [Usage guide](USAGE.md)

All five packages are public on npm under `@g-ul`. The release tag points
to commit `8b74a6a`. The development work for v0.2.0 stays on `feat/integration`.

| Included | Implementation |
| --- | --- |
| Stable IDs, immutable transactions, nested moves and copy policies | [Core](../packages/core/src) |
| Native drag sessions, horizontal sorting, handles, exclusions and restricted previews | [DOM](../packages/dom/src) |
| Simple, Nested and Transfer boards | [Vanilla](../examples/vanilla), [React](../examples/react), [AngularJS](../examples/angularjs) |
| Search, selected and bulk transfers, filtered insertion | [Shared transfer logic](../examples/shared/src/transfer.ts) |
| React-only homepage files | [Build configuration](../vite.website.config.mjs) and [iframe guide](REACT.md#embed-the-live-demos) |

The underlying Core type and copy rules remain available. The Types and
Advanced demos, explicit deletion and undo history are outside this release.
AngularJS 1.8.3 is end of life with unresolved high-severity advisories.
Keep its demo local and use trusted fixtures.

### Install from npm

Choose one adapter. npm installs its Core and DOM dependencies.

| App | Registry command | Runtime peer |
| --- | --- | --- |
| Vanilla JS | `npm install @g-ul/dnd-vanilla@0.1.0` | None |
| React | `npm install @g-ul/dnd-react@0.1.0` | React ^19.3.1 |
| Legacy AngularJS | `npm install @g-ul/dnd-angularjs@0.1.0` | AngularJS 1.8.3 |

For future releases, follow the [publishing checklist](NPM-PUBLISHING.txt).
Keep the root workspace, demos and lint tools private.

## v0.2.0 · Resume after the first release

Keep the original commits on `feat/integration` until they have been
integrated and verified. Start from updated `main`
so all packaging, security and website changes carry forward.

```sh
git switch main
git pull --ff-only
git switch -c feat/v0.2.0
git cherry-pick 93aa280 ebe2ef6
```

Apply the commits in order. Resolve overlaps in docs, demo navigation,
Docker inputs and browser tests by retaining the release checks and adding
the new examples. The standalone React build has an explicit page list.
Update it and the iframe tests before enabling new navigation there.
The two saved commits predate the npm rename. Update their imports to
`@g-ul/dnd-*` and retain the current workspace names and lockfile.

| Step | State | Next work |
| --- | --- | --- |
| 6.5 Types | Preserved in `93aa280` | Recheck locked cards, permitted types and keyboard controls. |
| 6.6 Advanced | Preserved in `ebe2ef6` | Recheck toolbox copies, unique IDs, Alt/Option and protected templates. |
| 6.7 Trash | First new implementation | Agree on explicit deletion semantics in [the API proposal](API-RFC.md) before coding. Never delete on drag end. |
| 6.8 Undo and redo | Proposed | Keep history in the example application. Decide keyboard shortcuts, history limit and reset behavior. |
| 6.9 Multi | Planned | Extend Transfer with batch copy and atomic rejection. |
| 6.10–6.12 | Planned | Check preview styling, focus, announcements, external drop isolation and parity gaps. |

Run the package and browser checks again. Assign new versions together
before packaging v0.2.0. Avoid reusing any published version.
