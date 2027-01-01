# @g-ul/dnd-core

Framework-independent drag-and-drop list transactions for TypeScript.

```sh
npm install @g-ul/dnd-core@0.1.0
```

Use `planDrop(snapshot, intent, model)` to validate a move or copy. Replace your snapshot with `result.next` only when `result.ok` is true.

Use stable list and item IDs. See the [guide and examples](https://github.com/G-UL/DnDGUL/blob/main/docs/API-RFC.md).

ES modules with TypeScript declarations. MIT license. See `dist/LICENSE` and `dist/NOTICE.md`.
