# React installation and website integration

Choose the integration that fits your site.

- **Use your own data and layout.** Install the local packages and render
  the [controlled board](#render-a-controlled-board) in your React app.
- **Preview the existing demos locally.** [Embed the static build](#embed-the-live-demos)
  in an iframe. The host page needs no React dependency.

## Install the local packages

The three DnDGUL packages are private workspaces at version `0.0.0`.
Use local npm archives until a public release. A registry install by name
is not available for this project yet.

The following commands assume sibling folders named `DnDGUL`, `dndgul-packs`
and `site`. Start in a fresh DnDGUL checkout with Node.js 26.15.1 and npm
11.21.3. Run `npm ci` once at the workspace root.

```sh
npm ci
npm run build:libs
mkdir -p ../dndgul-packs
npm pack -w packages/core -w packages/dom -w packages/react --pack-destination ../dndgul-packs
```

In your existing React website, install all three archives in one command
so npm resolves the matching local dependencies. The adapter uses the site's
React instance through its `^19.3.1` peer dependency. The example uses React
and React DOM 19.3.1 with `@types/react@19.3.4` and `@types/react-dom@19.3.0`.

```sh
cd ../site
npm install ../dndgul-packs/dndgul-core-0.0.0.tgz ../dndgul-packs/dndgul-dom-0.0.0.tgz ../dndgul-packs/dndgul-react-0.0.0.tgz
npm ls react @dndgul/react @dndgul/dom @dndgul/core
```

The site's package manifest and lockfile reference local files. Keep the
archives available at those paths for future installs, including CI. For
a site built in a separate checkout, put the archives in a versioned folder
inside that project and adjust the paths before installing. When testing
another build of `0.0.0`, use a fresh folder and reinstall from the new paths.

## Render a controlled board

Save this ESM TypeScript component as `Board.tsx` and render `<Board />`
in your application. For a framework with server components, put the hook
inside a client component. The example uses the automatic JSX runtime.

```tsx
import {useState} from "react";
import {useDnd, type UseDndOptions} from "@dndgul/react";

type Card = {id: number, title: string};
type Lane = {id: string, name: string, cards: readonly Card[]};

const initial: readonly Lane[] = [
    {id: "todo", name: "To do", cards: [
        {id: 13, title: "Review typography"},
        {id: 14, title: "Check contrast"}
    ]},
    {id: "done", name: "Done", cards: []}
];

const model: UseDndOptions<Lane, Card>["model"] = {
    getListId: lane => lane.id,
    getItems: lane => lane.cards,
    getItemId: card => card.id,
    withItems: (lane, cards) => ({...lane, cards})
};

export default function Board()
{
    const [value, setValue] = useState(initial);
    const dnd = useDnd({
        value,
        model,
        onCommit: ({next}) => setValue(next)
    });

    return (
        <div style={{display: "flex", gap: 24}}>
            {value.map(lane => (
                <section key={lane.id} style={{flex: 1}}>
                    <h2>{lane.name}</h2>
                    <ul aria-label={lane.name}
                        ref={dnd.listRef(lane.id)}
                        style={{minHeight: 96, background: "#eef0f7"}}>
                        {lane.cards.map(card => (
                            <li key={card.id}
                                ref={dnd.itemRef(lane.id, card.id)}
                                style={{padding: 12, cursor: "grab"}}>
                                {card.title}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}
```

Drag **Review typography** to **Done**. The first lane now contains ID 14
and the second contains ID 13. Refreshing resets this in-memory example.

| Data | How the board uses it |
| --- | --- |
| `value` | One ordered array of all lanes that can exchange items. |
| `lane.id` | Stable list identity shared by the model, React key and list ref. |
| `lane.cards` | Ordered cards. An empty array is a valid destination. |
| `card.id` | A stable string or number unique across the board, even after a move. |
| `withItems` | Returns a new lane with the replacement cards and preserves its other fields. |
| `onCommit({intent, next})` | Receives the accepted drop and the complete next array. Update both lanes together. |

Adapt the accessors to your own field names. Keep IDs independent of array
positions and editable titles. Give each independent board its own hook.
React renders the children. The refs attach drag behavior to the elements.
Keep empty lists tall enough to land a drop. Do not remove items on drag end.

The small example covers native dragging. For a website, include controls
for people using a keyboard or touch screen. See the working implementations.

- [Simple lists](../examples/react/src/simple.tsx) includes movement buttons,
  focus restoration and a live status message.
- [Nested lists](../examples/react/src/nested.tsx) uses the
  [recursive data model](../examples/shared/src/nested.ts) to move containers
  and edit an item by ID after it moves.
- [Transfer lists](../examples/react/src/transfer.tsx) uses `getSelection`
  for ordered batches and translates filtered drop positions back into the
  full data. Saving only a filtered list would discard hidden cards.

## Embed the live demos

**Local preview only.** The full examples build includes AngularJS 1.8.3
and links to the legacy demos. Keep it out of your public site's deployment
directory. For the public homepage, use the [React component](#render-a-controlled-board)
with your own layout. A [React-only static build](PHASE-6.md#react-homepage-work-in-parallel)
is still pending.

From the DnDGUL root, run `npm run build:examples` after installing
dependencies. Serve the **contents** of `examples/dist/` from a local-only
directory mounted at `/demos/dndgul/`. Keep the directory structure,
including `assets/`, the example index and the other adapters. The React
pages use relative links to these files. Serve the folder over HTTP with
directory indexes enabled. Exclude it from single-page application rewrites.

```html
<iframe
    title="DnDGUL interactive React demos"
    src="/demos/dndgul/react/"
    width="100%"
    height="900"
    loading="lazy">
</iframe>
```

To open a particular demo, use `/demos/dndgul/react/nested.html`,
`/demos/dndgul/react/transfer.html`, `/demos/dndgul/react/types.html` or
`/demos/dndgul/react/advanced.html`.
The frame keeps the demo styles separate
from the host page. Check that the host allows framing, test the links on
a narrow screen and keep scrolling available for long lists. Building the
examples does not publish packages or deploy your site.
