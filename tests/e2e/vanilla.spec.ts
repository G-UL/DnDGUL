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
