# Vanilla JavaScript with DnDGUL

This guide builds two connected lists in a browser with native drag and
drop. It uses plain JavaScript and Vite to resolve npm imports. No framework
or DnDGUL repository checkout is required.

## Install

In an existing Vite app, install the adapter. For a new project, run
these commands in an empty directory with Node.js and npm installed.

```sh
npm init -y
npm install @g-ul/dnd-vanilla@0.1.0
npm install --save-dev vite@8.4.5
```

## Create index.html

The empty destination needs a visible drop area. Each list stays mounted
while the card rows change.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <title>My board</title>
        <style>
            main {display: flex; gap: 24px}
            section {flex: 1}
            ul {min-height: 96px; background: #eef0f7}
            li {padding: 12px; cursor: grab}
        </style>
    </head>
    <body>
        <main>
            <section>
                <h2>To do</h2>
                <ul id="todo" aria-label="To do"></ul>
            </section>
            <section>
                <h2>Done</h2>
                <ul id="done" aria-label="Done"></ul>
            </section>
        </main>
        <script type="module" src="./main.js"></script>
    </body>
</html>
```

## Create main.js

`render()` creates the rows and pairs each DOM element with its original
ID. It returns bindings for **both** lists, including an empty one.

```js
import {attachDnd} from "@g-ul/dnd-vanilla";

let lists = [
    {id: "todo", cards: [
        {id: 13, title: "Review typography"},
        {id: 14, title: "Check contrast"}
    ]},
    {id: "done", cards: []}
];

const model = {
    getListId: list => list.id,
    getItems: list => list.cards,
    getItemId: card => card.id,
    withItems: (list, cards) => ({...list, cards})
};

function render() {
    return lists.map(list => {
        const element = document.getElementById(list.id);
        const items = list.cards.map(card => {
            const row = document.createElement("li");
            row.textContent = card.title;
            return {element: row, itemId: card.id};
        });

        element.replaceChildren(...items.map(item => item.element));
        return {element, listId: list.id, items};
    });
}

const adapter = attachDnd({
    model,
    lists: render(),
    getSnapshot: () => lists,
    onCommit({next}) {
        if (next === lists) return;
        lists = next;
        adapter.update(render());
    }
});
```

## Run and verify

Run `npx vite` and open the local URL it prints. Move **Review typography**
to **Done**, then drag it back below **Check contrast**. Each title should
appear once. Refreshing the page restores the initial order.

## Use it in your app

- When data changes outside a drop, replace `lists` and call
  `adapter.update(render())` with all current bindings.
- Call `adapter.dispose()` when removing the board, such as during a route
  change. Create a new adapter when mounting it again.
- For keyboard and touch access, provide [button actions using Core](USAGE.md#move-a-card-without-dragging).
  The [Simple demo](../examples/vanilla/src/main.ts) also restores focus.
- For horizontal lists, add `orientation: "horizontal"` to each list binding
  and arrange its items in a row with CSS.
