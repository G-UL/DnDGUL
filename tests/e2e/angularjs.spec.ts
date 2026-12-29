import type {IAngularStatic} from "angular";
import {resolve} from "node:path";
import {build} from "vite";
import type {DndController} from "@dndgul/dom";
import {expect,
		test} from "./fixtures";


for (const destroy of ["scope", "element"])
{
	test(
		`dnd-draggable rebinds changed IDs and releases on ${destroy} destruction`,
		async ({page}) => {
			await page.goto("/angularjs/");
			await expect(page.locator("#version")).toHaveText("1.8.3");
			const calls = await page.evaluate(
				destroy => {
					const angular = (window as Window &
									 {angular: IAngularStatic}).angular;
					const injector = angular.element(document.querySelector("main")!).injector();
					const compile = injector.get("$compile");
					const root = injector.get("$rootScope");
					const events: unknown[] = [];
					const row = document.createElement("li");
					row.setAttribute("dnd-controller",
									 "controller");
					row.setAttribute("dnd-list-id",
									 "listId");
					row.setAttribute("dnd-draggable",
									 "itemId");
					const controller: Pick<DndController, "registerItem"> = {
						registerItem(element,
									 listId,
									 itemId)
						{
							events.push([element === row,
										 listId,
										 itemId]);

							return () => events.push("release");
						}
					};
					const scope = Object.assign(root.$new(),
												{controller,
												 listId: 0,
												 itemId: 0 as number |
															  string |
															  undefined});
					const linked = compile(row)(scope);
					root.$digest();
					root.$digest();
					scope.itemId = undefined;
					root.$digest();
					scope.listId = 1;
					scope.itemId = "0";
					root.$digest();
					if (destroy === "scope") scope.$destroy();
					else linked.remove();

					scope.itemId = 3;
					root.$digest();
					if (destroy === "scope") linked.remove();
					else scope.$destroy();

					return events;
				},
				destroy
			);
			expect(calls).toEqual([[true,
									0,
									0],
								   "release",
								   [true,
									1,
									"0"],
								   "release"]);
		}
	);
}
test(
	"AngularJS renders native drops, changes orientation and releases destroyed targets",
	async ({page}) => {
		// Exercise the real controller without adding a test board to the demo.
		const result = await build({
			configFile: false,
			logLevel: "error",
			resolve: {alias: {"@dndgul/core": resolve("packages/core/src/index.ts"),
							  "@dndgul/dom": resolve("packages/dom/src/index.ts")}},
			build: {
				write: false,
				lib: {entry: resolve("packages/angularjs/src/index.ts"),
					  name: "testAdapter",
					  formats: ["iife"]}
			}
		});
		const bundle = Array.isArray(result) ? result[0] : result;
		if (!bundle ||
			!("output" in bundle)) throw new Error("Missing AngularJS test bundle");

		await page.goto("/angularjs/");
		await expect(page.locator("#version")).toHaveText("1.8.3");
		await page.addScriptTag({content: bundle.output[0].code});
		await page.evaluate(
			() => {
				const {angular, testAdapter} = window as unknown as {
					angular: IAngularStatic,
					testAdapter: typeof import("../../packages/angularjs/src/index")
				};
				const injector = angular.element(document.querySelector("main")!).injector();
				const root = injector.get("$rootScope");
				const scope = root.$new();
				const target = scope.$new();
				const state = {slots: "",
							   outcome: ""};
				const lists = [{id: 0,
								items: [13]},
							   {id: 1,
								items: [14]}];
				const controller = testAdapter.createDndController<typeof lists[number], number>(
					scope,
					{
						model: {
							getListId: list => list.id,
							getItems: list => list.items,
							getItemId: id => id,
							withItems: (list, items) => ({...list,
														  items: [...items]})
						},
						getSnapshot: () => lists,
						onCommit: ({intent}) => {
							state.slots += intent.slot;
						},
						onEnd: (_, outcome) => {
							state.outcome = outcome.status;
						}
					}
				);
				const board = document.createElement("section");
				board.innerHTML = `
					<ul dnd-controller="controller" dnd-list="0">
						<li dnd-controller="controller" dnd-list-id="0" dnd-draggable="13">Source</li>
					</ul>
					<ul dnd-controller="controller" dnd-list="1" dnd-orientation="axis">
						<li dnd-controller="controller" dnd-list-id="1" dnd-draggable="14"
							style="width: 180px; height: 60px">Target</li>
					</ul>
					<button ng-click="axis = 'horizontal'">Horizontal</button>
					<button ng-click="destroy()">Destroy target</button>
					<output ng-bind="state.slots"></output>
					<span id="outcome" ng-bind="state.outcome"></span>`;
				document.body.append(board);
				Object.assign(scope,
							  {controller,
							   state,
							   destroy: () => target.$destroy()});
				const compile = injector.get("$compile");
				const listsOnPage = board.querySelectorAll("ul");
				compile(listsOnPage[0]!)(scope);
				compile(listsOnPage[1]!)(target);
				for (const element of board.querySelectorAll("button, output, #outcome")) compile(element)(scope);
				root.$digest();
			}
		);
		const source = page.getByText("Source",
									  {exact: true});
		const target = page.getByText("Target",
									  {exact: true});
		const output = page.locator("output");
		// Below the vertical midpoint but left of the horizontal midpoint.
		const drop = () => source.dragTo(target,
										 {targetPosition: {x: 20,
														   y: 45}});
		await drop();
		await expect(output).toHaveText("1");
		await expect(page.locator("#outcome")).toHaveText("committed");
		await page.getByText("Horizontal").click();
		await drop();
		await expect(output).toHaveText("10");
		await page.getByText("Destroy target").click();
		await drop();
		await expect(page.locator("#outcome")).toHaveText("cancelled");
		await expect(output).toHaveText("10");
	}
);
