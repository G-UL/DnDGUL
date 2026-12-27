import type {Page} from "@playwright/test";
import {expect,
		test} from "./fixtures";


test(
	"move A2 before B1, reorder it and reset the Vanilla board",
	async ({page}) => {
		await page.goto("/vanilla/");
		const card = page.locator('[data-item="A2"]');
		const source = page.locator("#A .id");
		const target = page.locator("#B .id");
		await card.dragTo(page.locator('[data-item="B1"]'),
						  {targetPosition: {x: 40,
											y: 10}});
		await expect(source).toHaveCount(4);
		await expect(target).toHaveCount(6);
		await expect(target.first()).toHaveText("A2");
		await expect(page.locator("#moves")).toHaveText("1 move");
		await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		await card.dragTo(page.locator('[data-item="B1"]'),
						  {targetPosition: {x: 40,
											y: 54}});
		await expect(target.nth(1)).toHaveText("A2");
		await expect(page.locator("#moves")).toHaveText("2 moves");
		await page.getByRole("button",
							 {name: "Reset"}).click();
		await expect(source.nth(1)).toHaveText("A2");
		await expect(target.first()).toHaveText("B1");
		await expect(page.locator("#moves")).toHaveText("0 moves");
	}
);
test(
	"move cards by keyboard and refill an empty list on a narrow screen",
	async ({page}) => {
		await page.setViewportSize({width: 360,
									height: 800});
		await page.goto("/vanilla/");
		const up = page.getByRole("button",
								  {name: "Move A3 up"});
		await up.press("Enter");
		await expect(up).toBeFocused();
		await expect(page.locator("#A .id").nth(1)).toHaveText("A3");
		for (const id of ["A1", "A2", "A3", "A4", "A5"])
		{
			await page.getByRole("button",
								 {name: `Move ${id} to List B`}).press("Enter");
		}

		await expect(page.locator("#A li")).toHaveCount(0);
		await page.getByRole("button",
							 {name: "Move A1 to List A"}).press("Enter");
		await expect(page.locator("#A .id")).toHaveText("A1");
		await expect(page.locator("#B li")).toHaveCount(9);
		await expect(page.getByRole("status")).toHaveText("Moved A1 to List A, position 1.");
	}
);
test(
	"move Item 13 before Item 2 and edit the same item in its new column",
	async ({page}) => {
		await page.goto("/vanilla/");
		await page.getByRole("link",
							 {name: "Nested lists"}).click();
		const item = page.getByRole("button",
									{name: "Item 13",
									 exact: true});
		await item.click();
		await item.dragTo(page.getByRole("button",
										 {name: "Item 2",
										  exact: true}),
						  {targetPosition: {x: 30,
											y: 6}});
		await expect(page.locator("#left-1 button")).toHaveText(["Item 1",
																"Item 13",
																"Item 2"]);
		await expect(page.locator("#left-3 li")).toHaveCount(0);
		await page.getByLabel("Item number").fill("77");
		await page.getByLabel("Item number").press("Enter");
		await expect(page.locator("#left-1 button")).toHaveText(["Item 1",
																"Item 77",
																"Item 2"]);
		await expect(page.locator('[data-item="item-13"] > button')).toHaveAttribute("aria-pressed",
																					"true");
		await expect(page.locator("#moves")).toHaveText("1 move");
	}
);
test(
	"move a whole container and keep both child columns",
	async ({page}) => {
		await page.goto("/vanilla/nested.html");
		const container = page.getByRole("button",
										 {name: "Container 3"});
		await container.dragTo(page.getByRole("button",
											  {name: "Item 4",
											   exact: true}),
							   {targetPosition: {x: 30,
												 y: 8}});
		await expect(page.locator("#A > li > button")).toHaveText(["Container 1",
																   "Container 3",
																   "Item 4",
																   "Item 5",
																   "Item 6"]);
		await expect(page.locator("#A #left-3 button")).toHaveText("Item 13");
		await expect(page.locator("#A #right-3 button")).toHaveText("Item 14");
		await expect(page.locator("#right-2 li")).toHaveCount(0);
		await expect(page.locator("#moves")).toHaveText("1 move");
	}
);
test(
	"move a selection without dragging and exclude descendant destinations",
	async ({page}) => {
		await page.setViewportSize({width: 360,
									height: 800});
		await page.goto("/vanilla/nested.html");
		const destination = page.getByLabel("Destination");
		await page.getByRole("button",
							 {name: "Container 2"}).press("Enter");
		await expect(destination.locator('option[value="left-3"]')).toHaveCount(0);
		await expect(page.getByLabel("Item number")).toBeDisabled();
		await destination.selectOption("A");
		await page.getByRole("button",
							 {name: "Move",
							  exact: true}).press("Enter");
		await expect(page.locator("#A #left-3 button")).toHaveText("Item 13");
		await page.getByRole("button",
							 {name: "Reset"}).click();
		await expect(page.locator("#B #left-3 button")).toHaveText("Item 13");
		await expect(page.locator("#moves")).toHaveText("0 moves");
	}
);


/** Compare order and parentage without including transient selection styles. */
async function
tree(page: Page)
{
	return page.locator(".board ul").evaluateAll(
		lists => lists.map(list => ({
			id: list.id,
			items: Array.from(list.children,
							  item => item.getAttribute("data-item"))
		}))
	);
}


/** Pause a real drag over Item 7 so cancellation can be tested before release. */
async function
dragOverSeven(page: Page)
{
	const source = page.getByRole("button",
								  {name: "Item 4",
								   exact: true});
	const target = page.getByRole("button",
								  {name: "Item 7",
								   exact: true});
	await source.hover();
	const box = await target.boundingBox();
	if (!box) throw new Error("Item 7 is not visible");

	const x = box.x + box.width / 2;
	const y = box.y + box.height / 4;
	await page.mouse.down();
	await page.mouse.move(x,
						  y,
						  {steps: 12});
	// Some engines need a second movement over the target to fire dragover.
	await page.mouse.move(x + 1,
						  y);
	await expect(page.getByRole("status")).toContainText("Dragging Item 4");
	await expect(page.locator(".dndgul-preview")).toBeVisible();
}


test(
	"move the last card to the first slot and back to the end",
	async ({page}) => {
		await page.goto("/vanilla/");
		const card = page.locator('[data-item="A5"]');
		const order = page.locator("#A .id");
		await card.dragTo(page.locator('[data-item="A1"]'),
						  {targetPosition: {x: 40,
											y: 10}});
		await expect(order).toHaveText(["A5", "A1", "A2", "A3", "A4"]);
		await card.dragTo(page.locator('[data-item="A4"]'),
						  {targetPosition: {x: 40,
											y: 54}});
		await expect(order).toHaveText(["A1", "A2", "A3", "A4", "A5"]);
		await expect(page.locator("#moves")).toHaveText("2 moves");
		await expect(page.locator(".dndgul-preview")).toHaveCount(0);
	}
);
test(
	"Escape over Item 7 clears the marker and permits the next drag",
	async ({page}) => {
		await page.setViewportSize({width: 1280,
									height: 1024});
		await page.goto("/vanilla/nested.html");
		const before = await tree(page);
		const marker = page.locator(".dndgul-preview");
		await dragOverSeven(page);
		await page.keyboard.press("Escape");
		await expect(marker).toHaveCount(0);
		await page.mouse.up();
		await page.getByRole("button",
							 {name: "Item 8",
							  exact: true}).hover();
		await expect(marker).toHaveCount(0);
		await expect(page.getByRole("status")).toHaveText("Move cancelled.");
		await expect(page.locator("#moves")).toHaveText("0 moves");
		expect(await tree(page)).toEqual(before);

		await dragOverSeven(page);
		await page.mouse.up();
		await expect(page.locator("#B > li > button")).toHaveText(["Container 2",
																   "Item 4",
																   "Item 7",
																   "Item 8",
																   "Item 9"]);
		await expect(page.locator("#moves")).toHaveText("1 move");
		await expect(marker).toHaveCount(0);
	}
);
test(
	"leaving all lists removes the marker before release and cancels without a move",
	async ({page}) => {
		await page.setViewportSize({width: 1280,
									height: 1024});
		await page.goto("/vanilla/nested.html");
		const before = await tree(page);
		await dragOverSeven(page);
		await page.mouse.move(10,
							  100,
							  {steps: 12});
		await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		await page.mouse.up();
		await expect(page.getByRole("status")).toHaveText("Move cancelled.");
		await expect(page.locator("#moves")).toHaveText("0 moves");
		expect(await tree(page)).toEqual(before);
	}
);
test(
	"reject a container dropped into a descendant without falling back to the root",
	async ({page}) => {
		await page.goto("/vanilla/nested.html");
		const before = await tree(page);
		await page.getByRole("button",
							 {name: "Container 2"}).dragTo(
			page.getByRole("button",
						   {name: "Item 13"})
		);
		await expect(page.getByRole("status")).toHaveText(/Move (cancelled|rejected)\./);
		await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		await expect(page.locator("#moves")).toHaveText("0 moves");
		expect(await tree(page)).toEqual(before);
	}
);
test(
	"drop Item 4 into a newly emptied column and commit only to the deepest list",
	async ({page}) => {
		await page.goto("/vanilla/nested.html");
		const column = page.locator("#left-3");
		await page.getByRole("button",
							 {name: "Item 13"}).dragTo(
			page.getByRole("button",
						   {name: "Item 2",
							exact: true}),
			{targetPosition: {x: 30,
							  y: 6}}
		);
		await expect(column.locator("li")).toHaveCount(0);
		await page.getByRole("button",
							 {name: "Item 4",
							  exact: true}).dragTo(column);
		await expect(column.locator("button")).toHaveText("Item 4");
		await expect(page.locator("#A > li > button")).toHaveText(["Container 1",
																   "Item 5",
																   "Item 6"]);
		await expect(page.locator("#right-3 button")).toHaveText("Item 14");
		await expect(page.locator('[data-item="item-4"]')).toHaveCount(1);
		await expect(page.locator("#moves")).toHaveText("2 moves");
		await expect(page.locator(".dndgul-preview")).toHaveCount(0);
	}
);
