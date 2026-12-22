# Upstream feature inventory

This is a planning checklist for [R01–R12](REQUIREMENTS.md) and the
[API proposal](API-RFC.md). MVP means planned across Vanilla, React and
AngularJS. No row represents a passing DnDGUL test.

## Evidence

References below use line numbers from the v2.1.0 snapshot in [NOTICE](../NOTICE.md).

- **README** covers [source options](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/README.md#L33-L55), [list options](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/README.md#L56-L85) and [handles and styling](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/README.md#L87-L110).
- **D** refers to [dndDraggableSpec.js](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/test/dndDraggableSpec.js).
- **L** refers to [dndListSpec.js](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/test/dndListSpec.js).
- **N** refers to [dndNodragSpec.js](https://github.com/marceljuenemann/angular-drag-and-drop-lists/blob/d4d44806bc4e5b96ae8158d8d1569a470c664ed0/test/dndNodragSpec.js).
- **Demo** refers to the [historical review](DnDGUL-Source-Review-English.md). Its browser observations supplement the mocked event tests.

## MVP behaviors and intended differences

| Requirement | Upstream evidence | DnDGUL acceptance check |
| --- | --- | --- |
| R01 Sorting | `dnd-list`, `dnd-horizontal-list` (L 200–246) | Test both halves of an item on each axis, first, last and empty slots. Moving 4 after 6 in [4, 5, 6] yields [5, 6, 4]. |
| R02 Moves | `dnd-draggable` serializes data and the demo removes the source later (D 32–59, L 256–279, Demo) | Move A2 before B1. Preserve identity and publish both lists together exactly once. Never delete on dragend. |
| R03 Nesting | Recursive columns and independent targets (Demo) | Move Container 3 with 13 and 14 intact. Resolve the deepest eligible target once. Reject self and descendant destinations. |
| R04 Copies | Copy effect and toolbox (L 414–456, Demo) | Leave the original intact. Use the caller's cloning policy to assign fresh IDs throughout the copy, including nested lists. |
| R05 Eligibility | `dnd-disable-if`, `dnd-type`, `dnd-allowed-types` (D 11–23, 41–45, 93–100, L 8–105) | Reject disabled sources or targets and missing or mismatched restricted types. Revalidate on drop if state changes. Upstream lowercases types. Decide case handling before stabilizing the API. |
| R05 Effects | `dnd-effect-allowed` (D 64–77, L 414–498) | Test source and target move/copy combinations against browser limits. Reject empty intersections. Test modifier requests with and without permission. Upstream defaults to move at source and all at target. |
| R06 Handles | `dnd-nodrag`, `dnd-handle` (N 8–40) | Allow the handle inside an excluded zone. Keep inputs and native text dragging usable without starting a row drag. |
| R07 Styling | `dndDragging`, `dndDraggingSource`, `dndDragover`, `dndPlaceholder` (D 78–86, 119–141, L 116–133) | Support custom styles and a visible insertion marker. Ignore headers and decoration when computing slots. Keep empty columns hittable and React in control of its children. |
| R08 Cleanup | Leave handling (L 375–413) and Escape regression (Demo) | Moving between children keeps the preview. Leaving clears it. Press Escape over Item 7 while dragging Item 4. Expect no change or residual marker. Also test unmount and errors. |
| R09 Selection | `dnd-selected` on click (D 159–172, Demo) | Select Item 13, move it before Item 2, edit it to 77 and verify the moved item changes. Track selection by stable ID. |
| R10 Trash | Temporary destination array (Demo) | Commit explicit deletion only after acceptance. Cancellation preserves the item. |
| R11 Batch | Multi demo uses custom insertion (Demo) | Move A1 and A3 before B2 in order. Test copying too. Reject the whole batch for one invalid member or an ancestor with its descendant. |
| R12 Examples | Five scenarios (Demo) | Run Simple, Nested, Types, Advanced and Multi with shared fixtures across all adapters. Compare final state and commit counts in Chromium, Firefox and WebKit. Reuse the React scenarios on the website. |

## Callback mapping

These are behavioral equivalents. Legacy expression syntax, callback arguments
and browser event timing remain outside the MVP compatibility promise.

| Upstream hook | Planned treatment |
| --- | --- |
| `dnd-dragstart`, `dnd-dragover` (D 87–92, L 134–192) | R08 start and preview. R05 synchronous validation can veto placement. Preview leaves the model unchanged. |
| `dnd-drop` (README 77–80, L 280–322) | R05 supports rejection. Upstream defaults to insertion, falsy rejects, true delegates insertion to the caller and another truthy result supplies a replacement. Defer transformation and caller-managed insertion until they can preserve atomicity. |
| `dnd-inserted`, `dnd-moved`, `dnd-copied` (L 271–307, D 143–157, Demo) | R02/R04/R08 use one commit with the complete next snapshot. Upstream acceptance can skip automatic insertion. Never infer a completed move from an insertion callback. |
| `dnd-canceled`, `dnd-dragend` (D 107–157) | R08 reports cancellation and final cleanup. End never performs a second commit. |
| `dnd-selected` (D 159–172) | R09 leaves click handling and selection state with the application. |
| `dnd-linked` (D 143–157), `dnd-callback` (L 174–187, 308–322) | Defer link notification and passing a source function to the target. Use shared controller state for internal moves. |

## Remaining parity decisions

Before claiming full parity, implement and test each deferred behavior or
document the difference in the migration guide, including the deferred hooks above.

- **Link** (L 414–498). Require an application policy for references. Cover modifier keys and mixed effects. A link must never silently become a move.
- **External/native transfer** (D 32–59, L 21–59, 193–199, 341–373, 499–525). Keep `dnd-external-sources` behavior off by default. Any future opt-in must validate type, size and schema, reject malformed input and never inject HTML. Cross-tab transfers and legacy browser MIME fallbacks are unpromised.
- **Drag image** (D 101–106). Upstream tests the row image when dragging by a handle. Verify that behavior separately from a future caller-configurable image API.
- **Input and scrolling** ([quality requirements](REQUIREMENTS.md)). Design focus, announcements and a non-drag alternative from the start. Evaluate auto-scroll and stage full keyboard and touch testing separately.
