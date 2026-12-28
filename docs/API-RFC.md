# Proposed public API and package boundaries

Status — proposal for review. Package names, signatures and supported versions remain provisional.

## Installation and ownership

Use a private npm workspace root with one lockfile. Each row below has its own
`package.json`. Run `npm ci` at the root once the lockfile exists. npm may place
dependencies in the root `node_modules` or nest them where needed. Each workspace
must declare what it imports so its package also works outside the repository.

| Workspace | Proposed package | Runtime dependencies | Public entry points |
| --- | --- | --- | --- |
| `packages/core` | `@dndgul/core` | None | `prepareDrop`, `planDrop`, `planDelete`, model and result types |
| `packages/dom` | `@dndgul/dom` | Core | `createController`, list and item registration, disposal |
| `packages/vanilla` | `@dndgul/vanilla` | Core, DOM | `attachDnd` with update and dispose methods |
| `packages/react` | `@dndgul/react` | Core, DOM and peer `react` | `useDnd` with list and item refs |
| `packages/angularjs` | `@dndgul/angularjs` | Core, DOM and peer `angular` | `registerDnd` for AngularJS directives |

Framework peers let adapters use the host application's framework instance.
Keep the example apps private and pin their own runtime versions. A contributor
installing the whole repository gets both demo environments. A React website
installing only the React adapter should have no dependency on AngularJS.
Verify this with a clean consumer install from packed artifacts before release.

## Core contracts under review

[Core](../packages/core/src/index.ts) exports the types below and
`planDrop(snapshot, intent, model)`. Step 2.7 supports moving or copying
ordered selections within or between root and nested lists. `planDelete`
remains planned.

- A snapshot is a read-only array of root lists. `DndModel<List, Item>`
  reads application-specific IDs and items. Its `withItems` callback returns
  a replacement list. Nested models supply both child accessors together
  so the planner can rebuild an ancestor without mutating it.
- An `Id` is a string or number. Keep item IDs unique across the snapshot
  and list IDs unique across all levels. Moving an item preserves its ID.
- `DragSelection` identifies an ordered batch from one source list.
  `DropIntent` adds a target, slot and move or copy effect. For example,
  moving 4 to the end of [4, 5, 6] uses slot 3 before removal.
- `PlanResult<List>` exposes `next` on success and a `RejectionReason` on
  failure. The planner checks the source list and item against the current
  snapshot. Valid slots are integers from zero through the target list length.
  A move that leaves every item in its original position returns the original
  snapshot with `ok: true`. Callers can skip updates when `next === snapshot`.
  An actual move replaces the root array, affected lists and their ancestors.
  Moved items and untouched branches retain their original references.

### Ordered selections

Pass a nonempty array of distinct `itemIds` from one source list. The planner
inserts them together in the supplied order. For example, moving `[3, 1]`
from A `[1, 2, 3, 4]` to slot 1 of B `[5, 6]` returns A `[2, 4]` and
B `[5, 3, 1, 6]`. For a same-list move, the slot shifts left once for
each selected item originally before it. Copy slots never shift.

The result applies to the entire selection. Empty, duplicate or mixed-parent
selections, including an ancestor and its descendant, return `invalid-selection`.
A missing item returns `stale-source`. The target cannot be inside any
selected container. The planner checks the target once, then the original
items individually. Each validation receives the full selection in
`intent.itemIds`. No list is replaced unless the whole batch passes.

### Moving between root lists

Moving 13 from A `[13]` into slot 1 of B `[1, 2]` produces A `[]` and
B `[1, 13, 2]` in one `next` snapshot. Apply that snapshot once. Removing
from A never shifts B's insertion slot. An empty target accepts only slot 0.

The planner rejects a missing source item, an ambiguous source or target,
and a target already containing the moved ID before calling `withItems`.
Keep `withItems` pure. Its job is to construct each replacement list, while
the caller publishes the complete snapshot.

### Nested lists

Supply `model.children.getLists(item)` to return the item's columns in order
and an empty array for leaves. Implement `model.children.withLists(item, lists)`
as a pure replacement that preserves the container ID and unrelated fields.
Without these accessors, the planner sees only root lists.

The planner resolves IDs against the original tree, then rebuilds affected
paths from the bottom up. Moving a container preserves its entire subtree.
Targeting any list inside that container returns `cycle` before replacements
begin. Duplicate list or item IDs in a nested model are rejected as
`invalid-selection`.

`prepareDrop(snapshot, intent, model)` runs the same structural and permission
checks as `planDrop`. It returns either a rejection or `{ok: true, plan}`.
Calling `plan()` builds the next snapshot and returns a `PlanResult`. Copies
can still fail when the clone is validated. Use the prepared function only
for that snapshot and intent. Prepare again after any change. Applications
that need the result immediately can continue using `planDrop`.

### Copying from a toolbox

Represent the toolbox as a list in the snapshot. Request `effect: "copy"`
to insert a new item at the exact target slot and keep the template in place.
Even in the same list, a copy never adjusts the slot for removal.

For a flat template, the caller can supply a preallocated ID for each drop.

```ts
const result = planDrop(snapshot, {...intent, effect: "copy"}, {
    ...model,
    cloneItem: (card) => ({...card, id: nextCardId})
});
```

After all originals pass validation, the planner calls `cloneItem` once per
item in selection order. Allocate distinct IDs across the entire batch.
Return the entire subtree, preserving column and item order and
assigning new IDs to every item and list. The callback controls how to copy
application data and must leave the original untouched. The shallow copy in
the example is only suitable for flat data with no mutable children.

Without a clone policy the planner returns `forbidden`. A thrown clone error,
an ID collision or a change to the subtree shape returns `invalid-copy`
before any list is replaced. Copying into the original container's own
columns or descendants is rejected as `cycle`. The toolbox UI is still planned.

### Drop restrictions

Set `model.rules` to restrict moves and copies. For example, a toolbox
can offer only copies while a destination accepts only tasks.

```ts
const rules: DropRules<Lane, Card> = {
    getItemType: (card) => card.type,
    source: (list) => list.id === "tools" ? {allowedEffects: ["copy"]} : {},
    target: (list) => list.id === "tasks" ? {allowedTypes: ["task"]} : {},
    validate: ({target}) => !target.locked
};
```

- The planner reads the current source list and item and the actual target
  list, including nested columns. Either side can set `disabled: true`.
  Both must permit the requested effect. The planner never substitutes one
  effect for another. Browser modifier keys remain the DOM layer's concern.
- Omitted allowlists impose no restriction. An empty array allows nothing.
  A type restriction requires `getItemType` to return a matching string,
  ignoring case. A copied item's type must also pass this check.
- After structural and built-in checks, `validate` receives the current
  snapshot, source, target, original item and intent. It must synchronously
  return `true` to allow the drop. Keep all callbacks pure.
  Rule failures and thrown rule errors return `forbidden`. The planner
  checks rules before cloning or constructing any replacement lists.

## DOM controller contracts

[`createController(options)`](../packages/dom/src/controller.ts) manages
native drag sessions, previews and drop transactions.

- One `ControllerOptions` object covers all lists that can exchange items.
  Read `getSnapshot()` again at drop time to catch edits during a drag.
  `getSelection(listId, itemId)` supplies ordered IDs from that list and
  defaults to the dragged item alone.
- `DndController` registers existing list and item elements by stable IDs.
  Lists default to vertical. Each registration returns its own cleanup
  function so adapters can detach one element without disposing the scope.
  Items can attach before their parent list and detach independently.
- Within one controller, each element has one binding. List IDs and item IDs
  each have their own namespace. Duplicate bindings throw without replacing
  the original. Release a binding before reusing its element or ID. Repeated
  cleanup is safe even after reuse. `dispose()` releases all registrations
  and permanently closes the controller to new registrations.
- Registering an item sets `draggable="true"`. Cleanup restores the previous
  attribute. At `dragstart`, the source list must be registered and the
  selected IDs must be distinct, include the dragged item and belong to
  that list in the current snapshot. The session captures their order and
  the effects all selected items permit. Copy requires `cloneItem`.
- `onStart` receives an immutable session with a controller-local ID.
  The browser receives a fixed marker, never the application payload.
  A cancelled start after `onStart`, an uncommitted `dragend`, source
  detachment or disposal ends the session once with status `cancelled`.
  Starting a drag never changes the model.
- `onPreview` receives a proposed intent or `null` to clear the marker.
  Only `onCommit` receives the next snapshot.
  `onEnd` reports one outcome per started session, including cancellation
  or the core rejection reason. Repeated cleanup must not repeat callbacks.

### Cancellation and cleanup

The controller watches the source document only while a drag is active.
Escape, window blur, a hidden document or `pagehide` cancels the session.
The browser may handle Escape itself and send only `dragend`. Both paths
clear the preview and report one cancellation without calling `onCommit`.
Leaving a list alone clears its preview so the drag can continue elsewhere.

The controller removes temporary listeners and the pending start check
before invoking commit or end callbacks. A failed transfer read or an error
while clearing a preview also releases the session and propagates the error.
List and item registrations remain available for another drag until their
cleanup functions run or the controller is disposed.

### Insertion slots

For a registered list, [hit testing](../packages/dom/src/hit-test.ts) follows
rendered DOM order, including items inside wrappers. It skips decoration,
other lists and their descendants. Render items in model order along one
axis, top to bottom or left to right.

Compare the pointer's viewport Y coordinate (X for horizontal lists) with
each item's current midpoint. A pointer exactly on the midpoint selects
the slot after that item. Empty lists have slot zero. Count dragged items
in their original positions so Core can adjust same-list moves once.

### Drop preview

During an active drag, `dragover` on a registered list positions a line at
the insertion boundary. The default `.dndgul-preview` overlay is attached
to the document body and ignores pointer events. Set the CSS variable
`--dndgul-preview-color` on the document root to customize its color.
The line follows the current geometry on each dragover, including when
the pointer stays in the same slot.

Supply `onPreview` to render the marker yourself. It receives an intent
when the target, slot or effect changes, and `null` when the preview
clears. Leaving a list clears its preview and keeps the drag active.
Ending the drag or disposing the controller also clears the preview.

When the source permits both effects, Ctrl or Alt requests copy and the
default is move. A single permitted source effect stays fixed. Previews
are provisional. They never clone items or build a replacement snapshot.

### Nested targets

Step 3.8 starts at the innermost registered list and checks its own
insertion slot and permissions. If Core returns `forbidden`, the controller
tries the nearest registered ancestor in the same scope, using that list's
orientation and item positions. A cycle, missing target, stale selection or
invalid slot stops the search. If no list qualifies, the marker clears.

Nested previews call `prepareDrop`, so synchronous rules can run during
hover. Keep them pure. Drop resolves the candidates again against one fresh
snapshot and calls `plan()` only for the chosen list. A failed clone never
retries on an ancestor. Each native event is handled once as it bubbles.

### Drop transaction

Step 3.6 handles a native `drop` only for an active local session with
the internal transfer marker. The controller takes the selection from
the session, recalculates the slot and effect from the drop event, and
uses Core's prepared plan for the latest snapshot. A previous preview is optional.

On success, `onCommit({intent, next})` runs once. The application applies
the whole snapshot and owns rendering. A rejected drop skips `onCommit`.
In both cases the controller clears the preview and reports the outcome
through `onEnd`. Detaching elements during a commit or receiving a later
`dragend` cannot repeat that transaction or delete the source.

## Vanilla JavaScript adapter

Step 3.9 adds [`attachDnd`](../packages/vanilla/src/index.ts). Pass the
controller options and a `lists` array describing the rendered elements.
Use the same IDs as the model. Explicit bindings preserve the difference
between numeric `13` and string `"13"` without parsing HTML attributes.

In this example, the application's `render` function draws the board and
returns its bindings. Each entry has `element`, `listId`, optional
`orientation`, and an `items` array of `{element, itemId}` pairs.
Include empty lists with `items: []`. Give each nested list its own entry
and include only its own items.

```js
import { attachDnd } from '@dndgul/vanilla'

function mountBoard(initial, model, render) {
  let value = initial
  const dnd = attachDnd({
    model,
    lists: render(value),
    getSnapshot: () => value,
    onCommit({ next }) {
      value = next
      dnd.update(render(value))
    }
  })
  return dnd.dispose
}
```

Call `update(lists)` with the complete set of bindings after each render.
Unchanged registrations stay active. Removed or reassigned elements are
released before replacements attach. Duplicate IDs or elements throw
before existing bindings change. Call the returned cleanup function when
the board unmounts. Disposal is safe to repeat and closes the adapter to
further updates.

## React installation and controlled data

Step 4.2 exports [`useDnd`](../packages/react/src/use-dnd.ts) and the
types `UseDndOptions<List, Item>` and `DndBindings` from `@dndgul/react`.
All DnDGUL packages are private workspaces at version `0.0.0`.
The public npm installation command is reserved for a future release.

### Local installation

Inside this repository, run `npm ci` once at the root. The demo declares
React and React DOM 19.3.1. The adapter uses React as a peer (`^19.3.1`)
so it shares the application's React instance. React DOM belongs to the
application. The TypeScript demo also uses `@types/react@19.3.4` and
`@types/react-dom@19.3.0`.

To try the hook in a separate React project, build and pack
the three workspaces from the DnDGUL root. Use an empty directory for
the archives.

```sh
npm run build:libs
mkdir -p ../dndgul-packs
npm pack -w packages/core -w packages/dom -w packages/react --pack-destination ../dndgul-packs
```

From a sibling React project with compatible React dependencies, install
all three archives together so npm can resolve the local dependencies.

```sh
npm install ../dndgul-packs/dndgul-core-0.0.0.tgz ../dndgul-packs/dndgul-dom-0.0.0.tgz ../dndgul-packs/dndgul-react-0.0.0.tgz
```

### Controlled hook usage

The application owns one snapshot for all lists. Field names are flexible.
Here each lane has a unique name and a list of cards. Each card has a
numeric key that stays unique across the board even when it moves.
Give empty lists a minimum height so they remain reachable as drop targets.

```tsx
import { useState } from 'react'
import { useDnd, type UseDndOptions } from '@dndgul/react'

type Card = { key: number, title: string }
type Lane = { name: string, cards: readonly Card[] }

const model: UseDndOptions<Lane, Card>['model'] = {
  getListId: lane => lane.name,
  getItems: lane => lane.cards,
  getItemId: card => card.key,
  withItems: (lane, cards) => ({ ...lane, cards })
}

function Board() {
  const [value, setValue] = useState<readonly Lane[]>([
    { name: 'A', cards: [{ key: 13, title: 'Review typography' }] },
    { name: 'B', cards: [] }
  ])
  const dnd = useDnd({ value, model, onCommit: ({ next }) => setValue(next) })

  return value.map(lane => (
    <ul key={lane.name} ref={dnd.listRef(lane.name)} style={{ minHeight: 64 }}>
      {lane.cards.map(card => (
        <li key={card.key} ref={dnd.itemRef(lane.name, card.key)}>
          {card.title}
        </li>
      ))}
    </ul>
  ))
}
```

Use one hook for all lists that exchange items. Refs register existing
elements on attachment and release them on detach. Mounted refs stay stable
across rerenders while the list ID and orientation or item ID and parent
stay the same. If you wrap a ref, return its cleanup function or forward
`null` when React detaches the element. The last detached ref
disposes the controller. React owns the children. Each drop reads the latest
committed `value` and passes the next snapshot to `onCommit`.
If a card changes during a drag, the move preserves the edit. If the latest
model forbids the drop, `onEnd` reports the rejection and `onCommit` is
skipped. Callbacks use the latest committed render, so inline handlers
can read current application state.

Omit `onPreview` to use the default overlay. Supply it to render your own
marker. Switching between those modes replaces the bindings and cancels
an active drag. Updating the callback alone preserves the bindings.
Keep the selected ID in application state and resolve it against the latest
snapshot so editing a moved item updates its new location.

## Shared behavior

- `planDrop(snapshot, intent, model)` accepts a source list ID, ordered item IDs,
  target list ID, insertion slot before removal and move or copy effect.
  `planDelete(snapshot, selection, model)` handles explicit trash actions.
- Both return `{ ok: true, next }` or `{ ok: false, reason }`. Reject stale
  sources, forbidden targets, cycles and ambiguous ancestor/descendant batches
  before committing any change. Copy requires a caller-supplied clone policy
  with fresh IDs throughout the subtree.
- The DOM controller scopes each session, resolves the deepest eligible list
  and previews without changing data. On drop, validate against the current
  snapshot and call `onCommit` once on success. Cancellation and rejection
  leave the snapshot unchanged. End and disposal clear previews and listeners
  safely even when repeated. Never delete on `dragend`.
- Adapters share these rules. Vanilla callers update bindings after rendering.
  AngularJS directives schedule updates through the digest and dispose on
  `$destroy`. React bindings must survive StrictMode remounts.

## Website integration

Keep Simple, Nested, Types, Advanced and Multi in `examples/react`. The personal
website should reuse these components. The components should import the
adapter only through its public exports.
Keep demo fixtures and website routing outside the published adapter. Verify in
the website preview that moving Item 13 preserves editing and pressing Escape
clears the insertion marker without changing data.
