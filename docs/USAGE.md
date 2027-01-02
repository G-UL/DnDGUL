# Using DnDGUL 0.1.0

DnDGUL moves items in ordered lists. Your application owns the data, HTML
and styling. An adapter handles native drag events and reports the new
list order. You decide whether to save it in memory, a store or a database.

## Choose your starting point

| I want to… | Start here |
| --- | --- |
| Bind existing HTML elements | [Vanilla JavaScript](VANILLA.md) |
| Render a controlled component | [React](REACT.md#render-a-controlled-board) |
| Connect a legacy AngularJS controller | [AngularJS](ANGULARJS.md) |
| Move data from a button or a test | [Core](#move-a-card-without-dragging) |
| Build my own adapter | [DOM controller](API-RFC.md#dom-controller-contracts) |

Each adapter guide includes installation and a complete board. You can use
these packages from an ES module project without cloning DnDGUL.

## Connect your data

Start with a single array containing every list that can exchange cards.
The four functions in `model` tell DnDGUL how to read and update your
objects. This example uses `cards`, but your field could be called `rows`,
`tasks` or anything else.

```js
let lists = [
    {id: "todo", name: "To do", cards: [
        {id: 13, title: "Review typography"},
        {id: 14, title: "Check contrast"}
    ]},
    {id: "done", name: "Done", cards: []}
];

const model = {
    getListId: list => list.id,
    getItems: list => list.cards,
    getItemId: card => card.id,
    withItems: (list, cards) => ({...list, cards})
};
```

- Give every list a unique list ID and every card a unique card ID across
  the board. Keep IDs stable when moving, sorting or editing. The number
  `13` and the string `"13"` are different IDs.
- Keep the same order in the rendered rows and the corresponding data.
  A destination with no cards still needs a list element with visible height.
- Return a new object from `withItems`. Spreading the original keeps fields
  such as `name` intact. For trees, also supply [child accessors](API-RFC.md#nested-lists).

## Move a card without dragging

For a keyboard button, a menu command or a unit test, install Core directly.

```sh
npm install @g-ul/dnd-core@0.1.0
```

Put the data and model above in `move.mjs`, append this code and run
`node move.mjs`. No browser is required.

```js
import {planDrop} from "@g-ul/dnd-core";

const result = planDrop(lists, {
    sourceListId: "todo",
    itemIds: [13],
    targetListId: "done",
    slot: 0,
    effect: "move"
}, model);

if (result.ok) {
    lists = result.next;
    console.log(lists.map(list => list.cards.map(card => card.id)));
} else {
    console.log(result.reason);
}
```

The result is `[[14], [13]]`. The original arrays are unchanged.
A slot counts insertion boundaries **before** removal. In a list of
three cards, slot 0 goes first and slot 3 goes last, even when moving
a card within the same list.

## Handle a browser drop

Use one controller or hook per board. React receives the current array as
`value`. Vanilla and AngularJS use `getSnapshot: () => lists` to read the
latest data. In all three, `onCommit({intent, next})` receives the requested
operation and the complete updated board.

1. Replace the previous array with `next`. For React, use `setLists(next)`.
2. Let the framework render, or call `adapter.update(render())` in Vanilla.
3. Save the new order if needed. A same-position drop can return the original
   array, so compare references before counting a move or writing to storage.

Use `onEnd(session, outcome)` to clear temporary UI. Its status can be
`committed`, `cancelled` or `rejected`. Only a rejected outcome has a
`reason`. Never delete the source item on drag end.

## Customize behavior

| Goal | Configuration |
| --- | --- |
| Drag only from a grip | Set `handle: ".grip"` on the adapter and add that class to a child of each row. |
| Keep inputs editable | Set `noDrag: "input, textarea, button"` on the adapter. |
| Sort horizontally | Lay out the rows horizontally and [set the list orientation](API-RFC.md#insertion-slots). |
| Transfer multiple cards | Return ordered IDs from `getSelection(listId, itemId)`. Include the dragged card and use one source list. |
| Copy a card | Supply [`model.cloneItem`](API-RFC.md#copying-from-a-toolbox) with a fresh ID for every copy. |
| Change the marker | Set `--dndgul-preview-color` on the document root or supply [`onPreview`](API-RFC.md#drop-preview). |

For example, to lock a card, add `locked: true` to its data and pass
this model to your adapter. Use the same model for button actions.

```js
const restrictedModel = {
    ...model,
    rules: {
        source: (list, card) => ({disabled: card.locked === true})
    }
};
```

See [drop restrictions](API-RFC.md#drop-restrictions) for allowed types,
effects and synchronous validation. Keep these callbacks inexpensive
because they can run during hover.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The card snaps back | Save the complete `next` array. Check that both lists share a controller and that IDs match the model. |
| No marker over an empty list | Keep the list registered, give it a minimum height and check its permissions. |
| A selected group cannot move | Check for missing, duplicate or disallowed IDs. One invalid card rejects the whole group. |
| Filtered cards disappear | Translate the visible slot to the full data before saving. See [filtered transfers](DEVELOPMENT.md#transfer-lists). |
| A keyboard or touch user cannot drag | Provide move buttons or a menu using the same planner. Restore focus after rendering and announce the result. |
