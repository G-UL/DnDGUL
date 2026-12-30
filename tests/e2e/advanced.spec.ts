import {expect,
		test} from "./fixtures";


const templates = ["T1",
				   "T2",
				   "T3"];
const before = {targetPosition: {x: 40,
								 y: 10}};


for (const adapter of ["vanilla", "react", "angularjs"])
{
	test(
		`${adapter} keeps templates intact and copies into the chosen slot`,
		async ({page}) => {
			await page.goto(`/${adapter}/`);
			await page.getByRole("link",
								 {name: "Advanced"}).click();
			const tools = page.locator("#A .id");
			const layout = page.locator("#B .id");
			const changes = page.locator("#moves");
			const heading = page.locator('[data-item="T1"]');
			const first = page.locator('[data-item="C1"]');
			await expect(tools).toHaveText(templates);
			await heading.dragTo(page.locator("#B"));
			await expect(layout).toHaveText(["C1"]);
			await expect(changes).toHaveText("1 change");
			await first.dragTo(heading);
			await expect(layout).toHaveText(["C1"]);
			await expect(changes).toHaveText("1 change");
			await expect(page.getByRole("status")).toHaveText("No changes made.");

			await heading.dragTo(first,
								 before);
			await expect(layout).toHaveText(["C2",
											 "C1"]);
			await expect(page.locator("#B .title")).toHaveText(["Heading",
																"Heading"]);
			await first.dragTo(page.locator('[data-item="C2"]'),
							   before);
			await expect(layout).toHaveText(["C1",
											 "C2"]);
			await expect(changes).toHaveText("3 changes");
			await expect(tools).toHaveText(templates);
			await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		}
	);
	test(
		`${adapter} copies layout blocks with a modifier and resets the board`,
		async ({page}) => {
			await page.goto(`/${adapter}/advanced.html`);
			const image = page.getByRole("button",
										 {name: "Copy T2"});
			const layout = page.locator("#B .id");
			await image.press("Enter");
			await expect(image).toBeFocused();
			await page.getByRole("button",
								 {name: "Copy T3"}).press("Enter");
			await expect(layout).toHaveText(["C1",
											 "C2"]);
			await page.keyboard.down("Alt");
			try
			{
				await page.locator('[data-item="C1"]').dragTo(
					page.locator('[data-item="C2"]'),
					{...before,
					 steps: 12}
				);
			}
			finally
			{
				await page.keyboard.up("Alt");
			}

			await expect(layout).toHaveText(["C1",
											 "C3",
											 "C2"]);
			await expect(page.locator("#moves")).toHaveText("3 changes");
			await expect(page.locator("#B .title")).toHaveText(["Image",
																"Image",
																"Paragraph"]);
			await page.getByRole("button",
								 {name: "Up C3"}).press("Enter");
			await expect(page.getByRole("button",
										{name: "Down C3"})).toBeFocused();
			await expect(layout).toHaveText(["C3",
											 "C1",
											 "C2"]);
			await expect(page.locator("#moves")).toHaveText("4 changes");
			await page.getByRole("button",
								 {name: "Reset"}).click();
			await expect(layout).toHaveCount(0);
			await expect(page.locator("#moves")).toHaveText("0 changes");
			await image.press("Enter");
			await expect(layout).toHaveText(["C1"]);
		}
	);
}
