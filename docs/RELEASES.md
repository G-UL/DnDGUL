# Release plan

## v0.1.0 · First release candidate

`release/v0.1.0` starts at Step 6.4 (`32b0a60`). Merge this branch into
`main` for the first release. Keep `feat/integration` separate until the
next release cycle. No changes from Steps 6.5 or 6.6 are needed for v0.1.0.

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

### Verify and distribute

1. From a clean checkout use Node.js 26.15.1 and npm 11.21.3. Run `npm ci`,
   `npm audit`, `npm run check` and `docker compose run --build --rm e2e`.
   Review findings before publication, including the known AngularJS risk.
2. Run `npm run pack:release`. The five archives in `dist/packages/` and
   the website in `examples/react/dist/` are generated locally. Install
   the three matching archives for each consumer together. See the
   [React](REACT.md) and [AngularJS](ANGULARJS.md) guides.
3. Review the release PR against `main` and its GitHub Actions results.
   Tag the approved merge commit `v0.1.0`. Rebuild from that exact commit
   and check archive contents and versions before distribution.
4. Confirm npm access to the `@g-ul` scope and availability of each version.
   After publication approval, publish the verified Core archive first,
   then DOM, then Vanilla, React and AngularJS individually. Verify each
   exact version in the registry before proceeding. Root, demos and lint
   tooling remain private. Website deployment is a separate decision.

### Install locally

From a sibling app, with the DnDGUL checkout named `DnDGUL`, install
Core, DOM and the selected adapter. For example, for Vanilla JS run

```sh
npm install ../DnDGUL/dist/packages/g-ul-dnd-core-0.1.0.tgz ../DnDGUL/dist/packages/g-ul-dnd-dom-0.1.0.tgz ../DnDGUL/dist/packages/g-ul-dnd-vanilla-0.1.0.tgz
```

After npm publication, use the matching registry package instead.
Each adapter declares its own Core and DOM dependencies.

| App | Registry command after publication | Runtime peer |
| --- | --- | --- |
| Vanilla JS | `npm install @g-ul/dnd-vanilla@0.1.0` | None |
| React | `npm install @g-ul/dnd-react@0.1.0` | React ^19.3.1 |
| Legacy AngularJS | `npm install @g-ul/dnd-angularjs@0.1.0` | AngularJS 1.8.3 |

## v0.2.0 · Resume after the first release

Keep the original commits on `feat/integration` until they have been
integrated and verified. Once v0.1.0 is merged, start from updated `main`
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
