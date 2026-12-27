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
