# React installation and website integration

Choose the integration that fits your site.

- **Use your own data and layout.** Install the local packages and render
  the [controlled board](#render-a-controlled-board) in your React app.
- **Embed the React demos.** [Embed the static build](#embed-the-live-demos)
  in an iframe. The host page needs no React dependency.

## Install the local packages

The three DnDGUL packages are staged locally at version `0.1.0`.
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
npm install ../dndgul-packs/g-ul-dnd-core-0.1.0.tgz ../dndgul-packs/g-ul-dnd-dom-0.1.0.tgz ../dndgul-packs/g-ul-dnd-react-0.1.0.tgz
npm ls react @g-ul/dnd-react @g-ul/dnd-dom @g-ul/dnd-core
```

The site's package manifest and lockfile reference local files. Keep the
archives available at those paths for future installs, including CI. For
a site built in a separate checkout, put the archives in a versioned folder
inside that project and adjust the paths before installing. When testing
another build of `0.1.0`, use a fresh folder and reinstall from the new paths.

## Render a controlled board

Save this ESM TypeScript component as `Board.tsx` and render `<Board />`
in your application. For a framework with server components, put the hook
inside a client component. The example uses the automatic JSX runtime.

```tsx
import {useState} from "react";
import {useDnd, type UseDndOptions} from "@g-ul/dnd-react";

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

Run `npm run build:website` in DnDGUL after installing dependencies.
Copy **only the contents of `examples/react/dist/`** to the static website
directory served at `/demos/dndgul/react/`. Keep the assets, license files
and relative paths together. Serve directory indexes over HTTP and exclude
this folder from single-page application rewrites.

This build includes Simple, Nested and Transfer. The Demo home link stays
inside the React directory. The separate `examples/dist/` build includes
legacy AngularJS and should stay local.

```html
<iframe
    title="DnDGUL interactive React demos"
    src="/demos/dndgul/react/"
    width="100%"
    height="900"
    loading="lazy">
</iframe>
```

To open a particular demo, use `/demos/dndgul/react/nested.html` or
`/demos/dndgul/react/transfer.html`. The frame keeps the demo styles separate
from the host page. Check that the host allows framing, test the links on
a narrow screen and keep scrolling available for long lists. Building the
examples does not publish packages or deploy your site.
