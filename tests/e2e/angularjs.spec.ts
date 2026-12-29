import type {IAngularStatic} from "angular";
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
					const angular = (window as Window & {angular: IAngularStatic}).angular;
					const injector = angular.element(document.querySelector("main")!).injector();
					const compile = injector.get("$compile");
					const root = injector.get("$rootScope");
					const events: unknown[] = [];
					const row = document.createElement("li");
					row.setAttribute("dnd-controller", "controller");
					row.setAttribute("dnd-list-id", "listId");
					row.setAttribute("dnd-draggable", "itemId");
					const controller: Pick<DndController, "registerItem"> = {
						registerItem(element, listId, itemId)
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
