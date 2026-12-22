# DnDGUL | Upstream Source Review

**December 20, 2026 · Reviewed version v2.1.0 · Upstream source unchanged**

[Upstream repository](https://github.com/marceljuenemann/angular-drag-and-drop-lists) · [Nested lists demo](https://marceljuenemann.github.io/angular-drag-and-drop-lists/demo/#/nested)

The source and demos from the uploaded `angular-drag-and-drop-lists-master.zip` were run locally. The commit recorded in the ZIP is `d4d44806bc4e5b96ae8158d8d1569a470c664ed0`. The code locations and verification results below apply only to this snapshot.

**Key conclusion**  
The upstream library determines an insertion position within a single list, while the demo recursively renders that list. DnDGUL can retain this separation of responsibilities. To achieve consistent results across all three environments, first establish rules that determine the resulting lists and selection state together.

## 1. Moving Item 13 to another container

Container 2 in Dropzone B contains Container 3. Item 13 in its first column was selected and dropped immediately before Item 2 in the left column of Container 1 in Dropzone A.

| Stage | Source column | Destination column | Responsible component |
| --- | --- | --- | --- |
| Before dragging | `[13]` | `[1, 2]` | Demo data model |
| `dragstart` | `[13]` | `[1, 2]` | `dndDraggable` serializes the item as JSON for transfer. |
| `dragover` | `[13]` | `[1, 2]` | The inner `dndList` detects the upper half of Item 2 and indicates the insertion position. |
| Immediately after `drop` | `[13]` | `[1, 13, 2]` | The destination creates a new object from JSON and inserts it. |
| Immediately after `dragend` | `[]` | `[1, 13, 2]` | The source item's `dnd-moved` expression removes the original. |

The table shows only the displayed item numbers. The same two-stage behavior was observed within a single list. Moving 4 after 6 among the last three items in A changes `[4, 5, 6]` to `[4, 5, 6, 4]` immediately after `drop`, then to `[5, 6, 4]` after `dragend`. These intermediate values were read from the data model immediately after event handling; they do not imply that duplicate items were visible on screen.

**Porting consideration**  
If a server save begins immediately after insertion into the destination, the original item may still exist. The recommended default for DnDGUL is to publish the final model only once and pass that result to the completion callback.

## 2. Reading the upstream source

The line numbers below refer to [angular-drag-and-drop-lists.js](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/angular-drag-and-drop-lists.js) in the ZIP. The file defines the AngularJS module `dndLists` and registers four directives.

| Location | Code | What to examine |
| --- | --- | --- |
| 78–147 | `dndDraggable` | Watches the disabled state. On drag start, records the type and effects and writes data to `DataTransfer`. Internal drags can also pass source callbacks. |
| 272–366 | `dndList` | Reads allowed types, disabled state, external input settings, and orientation. Determines before/after placement using the midpoint of the direct child under the pointer. An accepting inner list stops event propagation. |
| 374–430 | `drop` | Reads data and checks type and effect. Determines whether to insert automatically based on the return value of `dnd-drop`. Calls `dnd-inserted` on success. |
| 154–193 | `dragend`, `click` | Calls one of the move, copy, link, or cancellation callbacks before `dnd-dragend`. Click selection is handled separately. |
| 438–448, 520–524 | `dragleave`, `stopDragover` | Checks whether the pointer actually left the list and clears the insertion indicator and highlight class. |
| 454–515, 629–634 | Type and effect resolution | Computes the intersection of effects permitted by the source, destination, and browser. Where possible, Ctrl prioritizes copy and Alt prioritizes link. The default priority is move, copy, then link. |
| 545–562 | Insertion position | Uses the placeholder index in `listNode.children` directly. Headers or decorative elements at the same level may cause a mismatch with the array index. |
| 572–624 | `dndNodrag`, `dndHandle` | Prevents row dragging from inputs and similar elements, while allowing drags initiated from a handle as an exception. |
| 636–650 | `dndState` | All directives in the module share drag state. This state does not contain the source parent path or descendant relationships. |

### Return values of dnd-drop

| Return value | Upstream behavior |
| --- | --- |
| No callback specified | Inserts the deserialized item by default. |
| Falsy values such as `false`, `null`, or `undefined` | Stops drop handling for this list. |
| `true` | Assumes the caller handled the drop. Skips automatic insertion but calls `dnd-inserted`. |
| Other truthy values | Inserts the returned value into the destination array. This can be used to transform items. |

The fact that `dnd-inserted` was called does not establish that default insertion occurred or that source removal is complete. This distinction is illustrated in lines 38–52 of `demo/multi/multi.js`.

## 3. How nesting is implemented

The structure becomes clear when reading the [demo template](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/demo/nested/nested.html) alongside the [initial model](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/demo/nested/nested.js).

- In `nested.html`, lines 7–27, `list.html` selects a template based on the item's `type`. A container renders each column in `item.columns` using `list.html` again. Each column is an independent drop target.
- In lines 36–50, A and B also use the same list template. The generated JSON is updated by the watcher in `nested.js`, lines 118–120.
- The toolbox in lines 56–68 allows copying only and increments the template number after copying. The editor in lines 71–75 is bound directly to the selected object.
- The trash zone in lines 77–83 uses a temporary array `[]` as its drop target. When the source removes the original during a move, the item no longer exists in any persistent list.
- `nested.css`, lines 7–11, gives empty lists a minimum height of 42px. DnDGUL examples also need a physical drop area for empty columns.

## 4. Runtime verification results

**Upstream tests**  
`test/index.html` was run in headless Chromium 158.0.8127.0 using AngularJS and angular-mocks 1.4.14, jQuery 3.5.1, and Jasmine 2.4.1.

| Test file | Passed | Failed |
| --- | ---: | ---: |
| `test/dndDraggableSpec.js` | 24 | 0 |
| `test/dndListSpec.js` | 116 | 0 |
| `test/dndNodragSpec.js` | 6 | 0 |
| **Total** | **146** | **0** |

The upstream tests mock events and data transfer objects in `test/mocks.js` and invoke the handlers. The separate demo checks below used Playwright mouse and keyboard input. AngularJS 1.4.3 and angular-route 1.2.16, as specified by the demo page, were served locally.

| Demo | Representative behavior verified in three repetitions |
| --- | --- |
| Simple | Dropping A2 before B1 removes it from A and makes it the first item in B. |
| Nested | Reordering in both directions within a list, moving 13 across lists, moving 4 into an empty column, moving Container 3 containing 13 and 14, copying from the toolbox, and deleting through the trash zone. |
| Types | When dragging Bob by the handle, a target with a mismatched type rejects the item and an allowed target accepts it. |
| Advanced | Dropping `all 10` to the right of `copy 25` leaves the original intact and inserts a copy between 25 and 26. |
| Multi | Selecting A1 and A3 and dropping them before B2 moves both items while preserving their order. |

### Two cases to use as DnDGUL regression tests

| Reproduction steps | Upstream result observed in all three repetitions | Recommended DnDGUL behavior |
| --- | --- | --- |
| Click Item 13 → move it before Item 2 → enter 77 in the Selected input | The selected object's value became 77, but the item in the new location remained 13. The selected object was no longer in the current tree. | Selection continues to refer to the same item after a move, and edits are reflected in its new location. |
| Drag Item 4 over Item 7 → press Esc in place → move the pointer | Both lists remained unchanged. One `.dndPlaceholder` and one `.dndDragover` remained one second after cancellation, and the insertion indicator remained after pointer movement. | Cancellation produces zero model changes and clears all preview indicators. |

The first behavior can be explained by the combination of JSON transfer and object-reference-based selection in the demo. Regarding the second, `dragend` clears classes on the source element but does not directly call the destination list's `stopDragover()`. Differences in browser event ordering require further verification.

**Verification scope**  
Only representative paths in the five demos were exercised. Other browsers, touch input, cross-tab transfers, and actual React and Vanilla JS implementations were outside the verification scope. The 146 tests belong to the uploaded AngularJS library.

## 5. Attribution and notices

The upstream `package.json` and `LICENSE` specify MIT. The upstream root `LICENSE` lists Marcel Juenemann 2014 and Google Inc. 2014–2016. The JavaScript header and README list Google Inc. 2014–2017. When incorporating upstream code, the recommendation is to preserve both the original license text and the copyright notices in the relevant files. DnDGUL's own license had not yet been decided at the time of this review.
