# Phase 6 integration review

Step 6.1 reviewed commit `e4bbe8a` on December 29, 2026 against the
[MVP requirements](REQUIREMENTS.md) and [feature inventory](FEATURE-INVENTORY.md).
The baseline passed 167 unit tests and 264 Playwright tests. The browser
suite ran in Chromium, Firefox and WebKit. All five packages passed the
archive contents check.

**R10 still needs an explicit delete operation.** For
copying and restrictions, start with the existing Core rules and test the
browser behavior before changing the API.

## Evidence by requirement

Covered means the current implementation and tests exercise the stated
behavior. Partial identifies a specific implementation or verification gap.
Missing means the public feature is absent.

| ID | Status | Evidence and remaining work |
| --- | --- | --- |
| R01 Sorting | Covered | [Simple lists](../tests/e2e/simple.spec.ts) exercise vertical boundaries and empty lists. [Horizontal sorting](../tests/e2e/horizontal.spec.ts) verifies first, last, middle and empty slots across all three adapters. [Hit testing](../tests/unit/dom/hit-test.test.ts) covers both axes and [AngularJS](../tests/e2e/angularjs.spec.ts) switches axes. |
| R02 Cross-list moves | Covered | [Core](../tests/unit/plan-drop.test.ts) checks atomic updates, stale IDs and replay. [DOM](../tests/unit/dom/controller.test.ts) checks a single commit even when rendering detaches the source. All three simple demos move cards between lists. |
| R03 Nesting | Covered | [Nested moves](../tests/unit/nested-moves.test.ts) and [browser scenarios](../tests/e2e/nested.spec.ts) cover subtree identity, descendant rejection and a single commit to the deepest eligible list. |
| R04 Copy and toolbox | Covered | [Copy tests](../tests/unit/copy.test.ts) check fresh subtree IDs and template reuse. [Advanced](../tests/e2e/advanced.spec.ts) tests repeated template copies, forbidden returns, reordering and Alt-drag copies across adapters. |
| R05 Restrictions | Covered | [Rules](../tests/unit/restrictions.test.ts) cover types, disabled endpoints, effects and synchronous validation. [Browser tests](../tests/e2e/horizontal.spec.ts) check markers, effects and commits for allowed and forbidden types across all adapters. [React](../tests/e2e/react.spec.ts) tests a target locked mid-drag. [Types](../tests/e2e/types.spec.ts) verifies disabled sources, note rejection, accepted tasks and keyboard controls in each adapter. |
| R06 Handles and exclusions | Covered | [DOM selectors](API-RFC.md#drag-handles-and-no-drag-zones) restrict drag starts. [Browser tests](../tests/e2e/horizontal.spec.ts) exercise inputs, selected text and a handle inside an excluded region across all three adapters. |
| R07 Styling | Partial | [Preview](../packages/dom/src/preview.ts) supports an overlay, CSS variable and custom callback. Hit tests ignore decoration. Verify custom classes, marker placement and cleanup in the browser with headers and empty lists. |
| R08 Lifecycle | Covered | [DOM](../tests/unit/dom/controller.test.ts) tests interrupted drags and callback cleanup. [React](../tests/e2e/react.spec.ts) and [AngularJS](../tests/e2e/angularjs.spec.ts) exercise teardown. Shared tests cover Escape, leaving and retry. |
| R09 Selection | Covered | [Nested scenarios](../tests/e2e/nested.spec.ts) move Item 13, edit it to 77 and locate it by the original ID in all three adapters. |
| R10 Trash | Missing | [Core exports](../packages/core/src/index.ts) include move and copy. The [proposed delete operation](API-RFC.md) is pending. Test accepted, cancelled and stale deletes without a temporary list or source deletion on drag end. |
| R11 Multi-selection | Partial | [Batch tests](../tests/unit/batch.test.ts) cover ordered moves and copies, invalid members and ancestor conflicts. [Transfer scenarios](../tests/e2e/transfer.spec.ts) cover filtered group moves. Add browser coverage for group copy and whole-batch rejection. |
| R12 Examples | Partial | Simple, Nested, Transfer, Types and Advanced run in all three adapters. Advanced still needs trash. Use Transfer for the Multi scenario once R11 browser checks pass and document that mapping. |

## Integration progress

1. **6.2 — Horizontal sorting verified.** All nine adapter and browser combinations
   passed. The [test board](../tests/e2e/horizontal.tsx) uses the existing
   orientation bindings. Each drop checks item order and the number of commits.
   The fixture builds in memory and stays out of the packages and demos.
2. **6.3 — Handles and exclusions verified.** The shared DOM controller
   checks selectors on pointer press. Existing boards retain whole-row dragging.
3. **6.4 — Restricted previews.** A Chromium test reproduced the move cursor
   and marker on a forbidden target. [Flat lists with rules](../packages/dom/src/preview.ts)
   now use Core's eligibility checks during hover. [Controller tests](../tests/unit/dom/controller.test.ts)
   verify live permission changes, no cloning on rejection and no additional
   snapshot reads for unrestricted flat previews. **6.5** shares the
   [Types fixture](../examples/shared/src/types.ts) across all three demos.
   The [iframe test](../tests/e2e/examples.spec.ts) also exercises the React
   Types page under a website subpath.
4. **6.6 — Advanced.** All three adapters use the [shared toolbox](../examples/shared/src/advanced.ts)
   for single-card copies, reorder controls and a protected template list.
   **6.7–6.9** cover explicit trash and Multi. Propose deletion semantics before adding
   the public API. Extend Transfer for batch copy and rejection. Each browser
   test should check IDs, order and commit count. Keep each change independently
   reviewable.
5. **6.10–6.12 — Final checks.** Verify custom previews, keyboard alternatives,
   focus, announcements and isolation of untrusted external drops. Rerun the
   browser matrix and record remaining gaps before claiming parity.

If time runs short, preserve verified single-item and nested moves. Report
unfinished requirements explicitly. Keep the [deferred parity decisions](FEATURE-INVENTORY.md#remaining-parity-decisions)
separate from MVP acceptance.

## React homepage work in parallel

The [React package example](REACT.md#render-a-controlled-board) can be
integrated independently. The [iframe test](../tests/e2e/examples.spec.ts)
covers relative assets and links under a simulated subpath. The current
[Vite build](../vite.config.mjs) includes the legacy AngularJS runtime and
the example index links to it. Keep the complete build local.

For a public iframe, prepare a React-only output and replace the All examples
link with a React-only index or site link. Verify navigation, asset requests
and the absence of AngularJS in the output. Phase 7 still needs to verify
the actual website locally with the packed adapter. Publishing and deployment
remain separate owner decisions.
