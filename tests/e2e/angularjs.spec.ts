import type {Page} from "@playwright/test";
import type {IAngularStatic} from "angular";
import {resolve} from "node:path";
import {build} from "vite";
import type {DndController} from "@g-ul/dnd-dom";
import {expect,
		test} from "./fixtures";


test(
	"ng-repeat releases replaced rows and rebinds the same card after reset",
	async ({page}) => {
		await page.goto("/angularjs/");
		const card = page.locator('[data-item="A2"]');
		const original = await card.elementHandle();
		await card.getByRole("button",
							 {name: "Move A2 to List B"}).click();
		await expect(page.locator("#B .id").last()).toHaveText("A2");
		expect(await original.getAttribute("draggable")).toBeNull();

		const moved = await card.elementHandle();
		await page.getByRole("button",
							 {name: "Reset"}).click();
		await expect(page.locator("#A .id").nth(1)).toHaveText("A2");
		expect(await moved.getAttribute("draggable")).toBeNull();
		await expect(card).toHaveAttribute("draggable",
										   "true");
		await card.dragTo(page.locator('[data-item="B1"]'),
						  {targetPosition: {x: 40,
											y: 10}});
		await expect(page.locator("#B .id").first()).toHaveText("A2");
		await expect(card).toHaveCount(1);
		await expect(page.locator("#moves")).toHaveText("1 move");
	}
);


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


async function
mountBoard(page: Page)
{
	// Exercise the real controller without adding a test board to the demo.
	const result = await build({
		configFile: false,
		logLevel: "error",
		resolve: {alias: {"@g-ul/dnd-core": resolve("packages/core/src/index.ts"),
						  "@g-ul/dnd-dom": resolve("packages/dom/src/index.ts")}},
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
			// Keep the controls and event log alive after the board is destroyed.
			const host = root.$new();
			const scope = host.$new();
			const target = scope.$new();
			const state = {slots: "",
						   outcomes: [] as string[]};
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
						state.outcomes.push(outcome.status);
					}
				}
			);
			const board = document.createElement("section");
			board.innerHTML = `
				<ul dnd-controller="controller" dnd-list="0">
					<li draggable="false" dnd-controller="controller" dnd-list-id="0" dnd-draggable="13">Source</li>
				</ul>
				<ul dnd-controller="controller" dnd-list="1" dnd-orientation="axis">
					<li dnd-controller="controller" dnd-list-id="1" dnd-draggable="14"
						style="width: 180px; height: 60px">Target</li>
				</ul>
				<button ng-click="axis = 'horizontal'">Horizontal</button>
				<button ng-click="destroy()">Destroy target</button>
				<button ng-click="destroyBoard()">Destroy board</button>
				<button ng-click="controller.dispose()">Dispose controller</button>
				<output ng-bind="state.slots"></output>
				<span id="outcome" ng-bind="state.outcomes.join(', ')"></span>`;
			document.body.append(board);
			Object.assign(host,
						  {controller,
						   state,
						   destroyBoard: () => scope.$destroy(),
						   destroy: () => target.$destroy()});
			const compile = injector.get("$compile");
			const listsOnPage = board.querySelectorAll("ul");
			compile(listsOnPage[0]!)(scope);
			compile(listsOnPage[1]!)(target);
			for (const element of board.querySelectorAll("button, output, #outcome")) compile(element)(host);
			root.$digest();
		}
	);
}


test(
	"AngularJS renders native drops, changes orientation and releases destroyed targets",
	async ({page}) => {
		await mountBoard(page);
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
		await expect(page.locator("#outcome")).toHaveText("committed, committed, cancelled");
		await expect(output).toHaveText("10");
	}
);
for (const action of ["Destroy board", "Dispose controller"])
{
	test(
		`${action} cancels an active drag once and restores the original attributes`,
		async ({page}) => {
			await mountBoard(page);
			const source = page.getByText("Source",
										  {exact: true});
			const target = page.getByText("Target",
										  {exact: true});
			const preview = page.locator(".dndgul-preview");
			const outcome = page.locator("#outcome");
			await expect(source).toHaveAttribute("draggable",
												 "true");
			await source.hover();
			const box = await target.boundingBox();
			if (!box) throw new Error("Target is not visible");

			const x = box.x + box.width / 2;
			const y = box.y + box.height / 2;
			await page.mouse.down();
			await page.mouse.move(x,
								  y,
								  {steps: 12});
			await page.mouse.move(x + 1,
								  y);
			await expect(preview).toBeVisible();

			// Dispatch without moving the pointer away from the valid drop target.
			await page.getByRole("button",
								 {name: action}).dispatchEvent("click");
			await expect(outcome).toHaveText("cancelled");
			await expect(preview).toHaveCount(0);
			await expect(source).toHaveAttribute("draggable",
												 "false");
			expect(await target.getAttribute("draggable")).toBeNull();
			await page.mouse.up();
			await page.getByText("Dispose controller").click();
			await page.getByText("Destroy board").click();
			await expect(outcome).toHaveText("cancelled");
			await expect(page.locator("output")).toBeEmpty();
		}
	);
}
