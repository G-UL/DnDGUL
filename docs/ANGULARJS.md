# AngularJS installation and board example

Use this guide to evaluate DnDGUL locally with a legacy AngularJS 1.8.3
application. [AngularJS support ended in January 2022](https://docs.angularjs.org/).
The runtime has unresolved high-severity npm advisories. Use trusted local
fixtures and keep this demo out of public deployments.

## Install the local packages

The packages are staged locally at version `0.1.0`. Start in the DnDGUL checkout
with Node.js 26.15.1 and npm 11.21.3. These commands assume a sibling folder
named `legacy-app` with an existing Vite and TypeScript project.

```sh
npm ci
npm run build:libs
mkdir -p ../dndgul-packs
npm pack -w packages/core -w packages/dom -w packages/angularjs --pack-destination ../dndgul-packs
```

Install all three archives together. The adapter uses the application's
AngularJS instance through its exact `angular@1.8.3` peer. If your app already
has this runtime, omit `angular@1.8.3` from the install command. Keep the
archives at the paths recorded in the app's lockfile for future installs.

```sh
cd ../legacy-app
npm install --save-exact angular@1.8.3 ../dndgul-packs/g-ul-dnd-core-0.1.0.tgz ../dndgul-packs/g-ul-dnd-dom-0.1.0.tgz ../dndgul-packs/g-ul-dnd-angularjs-0.1.0.tgz
npm install --save-dev --save-exact @types/angular@1.8.10
npm ls angular @g-ul/dnd-angularjs @g-ul/dnd-dom @g-ul/dnd-core
```

Run `npm audit` in the consumer app. With these versions, npm reported a
high-severity finding for `angular` and a moderate finding for
`@g-ul/dnd-angularjs` because it depends on that runtime. npm listed no fix.

## Connect your data

This standalone example uses two lanes. Each lane has a string ID and a
`cards` array. Each card has a numeric key that stays unique across the board,
even when the card moves. Adapt the four model functions to your data.

Save this as `src/main.ts` in the test app.

```ts
import angular, {type IScope} from "angular";
import {createDndController, registerDnd} from "@g-ul/dnd-angularjs";

type Card = {key: number, title: string};
type Lane = {id: string, name: string, cards: readonly Card[]};

function BoardController($scope: IScope)
{
    const board: {lists: readonly Lane[]} = {
        lists: [
            {id: "todo", name: "To do", cards: [
                {key: 13, title: "Review typography"},
                {key: 14, title: "Check contrast"}
            ]},
            {id: "done", name: "Done", cards: []}
        ]
    };
    const controller = createDndController<Lane, Card>($scope, {
        model: {
            getListId: lane => lane.id,
            getItems: lane => lane.cards,
            getItemId: card => card.key,
            withItems: (lane, cards) => ({...lane, cards})
        },
        getSnapshot: () => board.lists,
        onCommit: ({next}) => {
            board.lists = next;
        }
    });

    return {board, controller};
}

const app = angular.module("boardApp", [registerDnd(angular)]);
app.controller("BoardController", ["$scope", BoardController]);
angular.bootstrap(document.getElementById("board")!, [app.name], {strictDi: true});
```

Save this as `index.html`. The minimum height keeps the empty lane available
as a drop target. AngularJS expressions preserve the numeric card keys.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <title>AngularJS board</title>
        <style>
            #board {display: flex; gap: 24px}
            section {flex: 1}
            ul {min-height: 96px; background: #eef0f7}
            li {padding: 12px; cursor: grab}
        </style>
    </head>
    <body>
        <main id="board" ng-controller="BoardController as vm">
            <section ng-repeat="lane in vm.board.lists track by lane.id">
                <h2 ng-bind="lane.name"></h2>
                <ul aria-label="{{lane.name}}"
                    dnd-controller="vm.controller"
                    dnd-list="lane.id">
                    <li ng-repeat="card in lane.cards track by card.key"
                        dnd-controller="vm.controller"
                        dnd-list-id="lane.id"
                        dnd-draggable="card.key"
                        ng-bind="card.title"></li>
                </ul>
            </section>
        </main>
        <script type="module" src="/src/main.ts"></script>
    </body>
</html>
```

Run `npm run dev` in the test app. Drag **Review typography** into **Done**,
then back above **Check contrast**. Each card should appear exactly once.
For arrow buttons and focus restoration, see the [simple demo](../examples/angularjs/src/main.ts).

## Integrate with an existing app

- Call `registerDnd(angular)` before bootstrap and add its return value,
  `dndgul`, to the app's module dependencies. Reuse your existing bootstrap
  and controller registration. Creating the same app module again with a
  dependency array replaces it.
- Replace legacy `dndLists` bindings deliberately. In DnDGUL, `dnd-list`
  and `dnd-draggable` take IDs. The two libraries share directive names,
  so keep them in separate AngularJS applications during migration.
- Share one controller across all lanes that exchange cards. Assign the
  entire `next` snapshot synchronously in `onCommit`. Removing the original
  card again in `dragend` would corrupt the result.
- The adapter schedules view updates through `$evalAsync()` and disposes
  the controller when the board scope is destroyed. See the
  [development guide](DEVELOPMENT.md#angularjs-workspace) for orientation,
  lifecycle and directive details.
