# Requirements — approved direction, implementation baseline
2026-12-20. Goal: feature parity across Vanilla JS, React and AngularJS, not exact legacy API compatibility.

## MVP acceptance
| ID | Requirement | Acceptance |
|---|---|---|
| R01 | Sort vertical and horizontal lists | Move forward/backward, first/last, empty list; correct indices |
| R02 | Cross-list moves | One atomic commit; no duplicates or lost items |
| R03 | Nested lists and containers | Move entire subtree, preserve descendants; reject self/descendant drops; deepest eligible target wins |
| R04 | Copy and toolbox | Original unchanged; copied subtree has unique IDs; caller-defined clone policy |
| R05 | Restrictions | Allowed types, disabled source/target, allowed effects and synchronous validation; rejected drop leaves state unchanged |
| R06 | Handles and no-drag zones | Drag only from configured handle; inputs remain usable |
| R07 | Placeholder and styling | Correct insertion marker; custom classes/CSS; decorative children excluded from index calculation |
| R08 | Lifecycle | Start, preview, commit, cancel/end callbacks; one successful commit; no model change on cancel; cleanup on Esc, leave, unmount and errors |
| R09 | Selection | Stable item ID; moving selected Item 13 then editing changes the moved item |
| R10 | Trash | Explicit delete operation; no persistent dummy list |
| R11 | Multi-selection | Ordered batch move/copy, all-or-nothing validation; reject ambiguous ancestor+descendant selection |
| R12 | Examples | Simple, Nested, Types, Advanced and Multi demos in all three adapters; shared fixtures and equivalent outcomes |

## Full parity follow-up (not silently dropped)
Link effect, external/native data transfers, custom drag images, custom drop transformation/handling and legacy callback equivalents must be inventoried against upstream README and tests. Implement or document explicit differences before claiming parity. External drops default off; validate type, size and schema; never trust serialized input or inject HTML. Link semantics require an application-defined policy. No cross-tab guarantee initially.

## Quality
Strict TypeScript; no framework dependency in core; no runtime dependencies unless justified. Browser tests in Chromium, Firefox and WebKit; test cancellation and selection regressions in historical review. AngularJS is EOL: isolate dependency, document risk and supported version. Keyboard accessibility design from start (focus, semantic markup, announcements, non-drag alternative); full keyboard and touch support staged, no unsupported accessibility claims. Auto-scroll evaluate during parity work. No backend required.
