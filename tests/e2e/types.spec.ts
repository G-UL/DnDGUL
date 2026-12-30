import {expect,
		test} from "./fixtures";


const mixed = ["T1",
			   "N1",
			   "T2",
			   "N2"];
const tasks = ["T3",
			   "T4"];


for (const adapter of ["vanilla", "react", "angularjs"])
{
	test(
		`${adapter} rejects notes and locked tasks, then moves a task once`,
		async ({page}) => {
			await page.goto(`/${adapter}/`);
			await page.getByRole("link",
								 {name: "Types"}).click();
			const source = page.locator("#A .id");
			const target = page.locator("#B .id");
			const moves = page.locator("#moves");
			await expect(source).toHaveText(mixed);
			await expect(target).toHaveText(tasks);

			for (const id of ["N1", "T2"])
			{
				await page.locator(`[data-item="${id}"]`).dragTo(target.first());
				await expect(source).toHaveText(mixed);
				await expect(target).toHaveText(tasks);
				await expect(moves).toHaveText("0 moves");
				await expect(page.locator(".dndgul-preview")).toHaveCount(0);
			}

			await page.locator('[data-item="T1"]').dragTo(
				page.locator('[data-item="T3"]'),
				{targetPosition: {x: 40,
								  y: 10}}
			);
			await expect(source).toHaveText(mixed.slice(1));
			await expect(target).toHaveText(["T1",
											 ...tasks]);
			await expect(moves).toHaveText("1 move");
			await page.getByRole("button",
								 {name: "Reset"}).click();
			await expect(source).toHaveText(mixed);
			await expect(target).toHaveText(tasks);
			await expect(moves).toHaveText("0 moves");
		}
	);
	test(
		`${adapter} applies type restrictions to keyboard moves and restores focus`,
		async ({page}) => {
			await page.setViewportSize({width: 360,
										height: 800});
			await page.goto(`/${adapter}/types.html`);
			const note = page.locator('[data-item="N1"]');
			const task = page.locator('[data-item="T1"] .transfer');
			await expect(note.locator(".transfer")).toBeDisabled();
			await expect(page.locator('[data-item="T2"] button:disabled')).toHaveCount(3);
			await note.locator(".up").press("Enter");
			await expect(note.locator(".down")).toBeFocused();
			await expect(page.locator("#A .id").first()).toHaveText("N1");
			await task.press("Enter");
			await expect(task).toBeFocused();
			await expect(page.locator("#B .id")).toHaveText([...tasks,
															 "T1"]);
			await task.press("Enter");
			await expect(page.locator("#A .id")).toHaveText(["N1",
															 "T2",
															 "N2",
															 "T1"]);
			await expect(page.locator("#B .id")).toHaveText(tasks);
			await expect(page.locator("#moves")).toHaveText("3 moves");
		}
	);
}
