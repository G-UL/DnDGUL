import {expect,
		test} from "./fixtures";


const available = ["A1",
				   "A2",
				   "A3",
				   "A4",
				   "A5"];
const selected = ["B1",
				  "B2",
				  "B3",
				  "B4",
				  "B5"];


for (const adapter of ["vanilla", "react", "angularjs"])
{
	test.describe(
		adapter,
		() => {
			test(
				"Add All and Remove All append in order as one move each",
				async ({page}) => {
					await page.goto(`/${adapter}/`);
					await page.getByRole("link",
										 {name: "Transfer lists"}).click();
					const add = page.getByRole("button",
											   {name: "Add All",
												exact: true});
					const remove = page.getByRole("button",
												  {name: "Remove All",
												   exact: true});
					const left = page.locator("#A .id");
					const right = page.locator("#B .id");
					const moves = page.locator("#moves");
					// The static buttons can appear before the board has initialized.
					await expect(left).toHaveText(available);
					await expect(right).toHaveText(selected);
					await add.press("Enter");
					await expect(left).toHaveCount(0);
					await expect(right).toHaveText([...selected,
													...available]);
					await expect(add).toBeDisabled();
					await expect(remove).toBeFocused();
					await expect(moves).toHaveText("1 move");
					await expect(page.getByRole("status")).toHaveText("Moved 5 cards to Selected.");

					await remove.press("Enter");
					await expect(left).toHaveText([...selected,
												   ...available]);
					await expect(right).toHaveCount(0);
					await expect(remove).toBeDisabled();
					await expect(add).toBeFocused();
					await expect(moves).toHaveText("2 moves");

					await page.getByRole("button",
										 {name: "Reset"}).click();
					await expect(left).toHaveText(available);
					await expect(right).toHaveText(selected);
					await expect(moves).toHaveText("0 moves");
				}
			);
			test(
				"bulk transfer uses the current order and an empty list accepts a drag",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					await page.locator('[data-item="A5"]').dragTo(page.locator('[data-item="A1"]'),
																  {targetPosition: {x: 40,
																					y: 10}});
					await page.getByRole("button",
										 {name: "Add All"}).click();
					await expect(page.locator("#B .id")).toHaveText([...selected,
																	 "A5",
																	 "A1",
																	 "A2",
																	 "A3",
																	 "A4"]);
					// Aim at the visible empty-state prompt. The full list extends below the viewport.
					await page.locator('[data-item="B1"]').dragTo(page.locator("#A"),
																  {targetPosition: {x: 80,
																					y: 40}});
					await expect(page.locator("#A .id")).toHaveText(["B1"]);
					await expect(page.locator("#B li")).toHaveCount(9);
					await expect(page.locator("#moves")).toHaveText("3 moves");
				}
			);
			test(
				"on narrow screens a single transfer keeps focus on the moved card",
				async ({page}) => {
					await page.setViewportSize({width: 360,
												height: 800});
					await page.goto(`/${adapter}/transfer.html`);
					await page.getByRole("button",
										 {name: "Remove Write page copy"}).press("Enter");
					await expect(page.getByRole("button",
												{name: "Add Write page copy"})).toBeFocused();
					await page.getByRole("button",
										 {name: "Remove All"}).click();
					await expect(page.locator("#A .id")).toHaveText([...available,
																	 ...selected]);
					await expect(page.locator("#B li")).toHaveCount(0);
					await expect(page.locator("#moves")).toHaveText("2 moves");
				}
			);
			test(
				"row clicks, checkboxes and Space toggle independent batches in list order",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const add = page.getByRole("button",
											   {name: /^Add \(/});
					const remove = page.getByRole("button",
												  {name: /^Remove \(/});
					const palette = page.getByRole("checkbox",
												   {name: "A2 Pick a color palette"});
					const icons = page.locator('[data-item="A4"] .title');
					const contrast = page.getByRole("checkbox",
													{name: "B3 Check contrast"});
					await expect(add).toBeDisabled();
					await expect(remove).toBeDisabled();
					await icons.click();
					await expect(add).toHaveText("Add (1)");
					await icons.click();
					await expect(add).toBeDisabled();
					await icons.click();
					await palette.check();
					await contrast.press("Space");
					await expect(add).toHaveText("Add (2)");
					await expect(remove).toHaveText("Remove (1)");
					await expect(page.locator("#moves")).toHaveText("0 moves");

					await add.press("Enter");
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "A3",
																	 "A5"]);
					await expect(page.locator("#B .id")).toHaveText([...selected,
																	 "A2",
																	 "A4"]);
					await expect(palette).toBeFocused();
					await expect(palette).not.toBeChecked();
					await expect(contrast).toBeChecked();
					await expect(add).toBeDisabled();
					await expect(page.locator("#moves")).toHaveText("1 move");

					await page.locator('[data-item="B1"] .id').click();
					await remove.click();
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "A3",
																	 "A5",
																	 "B1",
																	 "B3"]);
					await expect(page.locator("#B .id")).toHaveText(["B2",
																	 "B4",
																	 "B5",
																	 "A2",
																	 "A4"]);
					await expect(remove).toBeDisabled();
					await expect(page.locator("input:checked")).toHaveCount(0);
					await expect(page.locator("#moves")).toHaveText("2 moves");
				}
			);
			test(
				"individual arrows and bulk transfers clear only moved checks until reset",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const first = page.locator('[data-item="A1"]');
					const last = page.locator('[data-item="A5"] input');
					const other = page.locator('[data-item="B2"] input');
					await first.locator("input").check();
					await last.check();
					await other.check();
					await first.getByRole("button").click();
					await expect(page.locator("#B .id")).toHaveText([...selected,
																	 "A1"]);
					await expect(first.locator("input")).not.toBeChecked();
					await expect(last).toBeChecked();
					await page.getByRole("button",
										 {name: "Add All"}).click();
					await expect(last).not.toBeChecked();
					await expect(other).toBeChecked();
					await page.getByRole("button",
										 {name: "Reset"}).click();
					await expect(page.locator("input:checked")).toHaveCount(0);
					await expect(page.getByRole("button",
												{name: "Remove (0)"})).toBeDisabled();
				}
			);
			test(
				"independent searches limit checked transfers and preserve hidden checks",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const left = page.getByRole("searchbox",
												{name: "Search Available"});
					const right = page.getByRole("searchbox",
												 {name: "Search Selected"});
					const first = page.locator('[data-item="A1"] input');
					await first.check();
					await page.locator('[data-item="A2"] input').check();
					await left.fill("  PALETTE ");
					await right.fill("b3");
					await expect(page.locator("#A .id")).toHaveText(["A2"]);
					await expect(page.locator("#B .id")).toHaveText(["B3"]);
					await expect(page.locator("#title-A span")).toHaveText("1 of 5");
					await page.getByRole("button",
										 {name: "Add (1)"}).press("Enter");
					await expect(right).toBeFocused();
					await expect(page.getByRole("status")).toContainText("hidden");
					await expect(page.locator("#A li")).toHaveCount(0);
					await expect(page.getByRole("button",
												{name: "Add All Matches (0)"})).toBeDisabled();
					await left.clear();
					await expect(first).toBeChecked();
					await expect(page.locator("#B .id")).toHaveText(["B3"]);
					await right.clear();
					await expect(page.locator("#B .id")).toHaveText([...selected,
																	 "A2"]);
					await expect(page.locator("#moves")).toHaveText("1 move");
				}
			);
			test(
				"filtered bulk actions move only matches in order and reset clears both searches",
				async ({page}) => {
					await page.setViewportSize({width: 360,
												height: 800});
					await page.goto(`/${adapter}/transfer.html`);
					const left = page.locator("#search-A");
					const right = page.locator("#search-B");
					await left.fill("p");
					await right.fill("A");
					await page.getByRole("button",
										 {name: "Add All Matches (3)"}).click();
					await expect(page.locator("#A li")).toHaveCount(0);
					await right.fill("palette");
					await page.getByRole("button",
										 {name: "Remove All Matches (1)"}).click();
					await expect(page.locator("#A .id")).toHaveText(["A2"]);
					await right.clear();
					await expect(page.locator("#B .id")).toHaveText([...selected,
																	 "A3",
																	 "A5"]);
					await right.fill("missing");
					await expect(page.getByRole("button",
												{name: "Remove All Matches (0)"})).toBeDisabled();
					await expect(page.locator("#moves")).toHaveText("2 moves");
					await page.getByRole("button",
										 {name: "Reset"}).click();
					await expect(left).toHaveValue("");
					await expect(right).toHaveValue("");
					await expect(page.locator("#A .id")).toHaveText(available);
					await expect(page.locator("#B .id")).toHaveText(selected);
				}
			);
			test(
				"filtered drops use visible neighbors without losing hidden cards",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const left = page.locator("#search-A");
					const right = page.locator("#search-B");
					await left.fill("p");
					await right.fill("B3");
					await page.locator('[data-item="A5"]').dragTo(page.locator('[data-item="A2"]'),
																  {targetPosition: {x: 40,
																					y: 10}});
					await expect(page.locator("#A .id")).toHaveText(["A5",
																	 "A2",
																	 "A3"]);
					await page.locator('[data-item="A2"]').dragTo(page.locator('[data-item="B3"]'),
																  {targetPosition: {x: 40,
																					y: 10}});
					await left.clear();
					await right.clear();
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "A5",
																	 "A3",
																	 "A4"]);
					await expect(page.locator("#B .id")).toHaveText(["B1",
																	 "B2",
																	 "A2",
																	 "B3",
																	 "B4",
																	 "B5"]);
					await expect(page.locator("#moves")).toHaveText("2 moves");
				}
			);
			test(
				"dropping after the last match inserts before trailing hidden cards",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const right = page.locator("#search-B");
					await right.fill("B2");
					await page.locator('[data-item="A1"]').dragTo(page.locator('[data-item="B2"]'),
																  {targetPosition: {x: 40,
																					y: 54}});
					await expect(page.locator("#title-B span")).toHaveText("1 of 6");
					await expect(page.getByRole("status")).toContainText("hidden");
					await right.clear();
					await expect(page.locator("#B .id")).toHaveText(["B1",
																	 "B2",
																	 "A1",
																	 "B3",
																	 "B4",
																	 "B5"]);
					await expect(page.locator("#moves")).toHaveText("1 move");
				}
			);
			test(
				"a destination with no matches appends the group after all hidden cards",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const left = page.locator("#search-A");
					await page.locator('[data-item="A3"] input').check();
					// Search by the incoming ID so only one card appears after the drop.
					await left.fill("B2");
					await expect(page.locator("#A li")).toHaveCount(0);
					await page.locator('[data-item="B2"] input').check();
					await page.locator('[data-item="B1"] input').check();
					await page.locator('[data-item="B2"]').dragTo(page.locator("#A"),
																  {targetPosition: {x: 80,
																					y: 40}});
					await expect(page.locator("#A .id")).toHaveText(["B2"]);
					await expect(page.getByRole("status")).toContainText("Moved 2 cards to Available.");
					await left.clear();
					await expect(page.locator("#A .id")).toHaveText([...available,
																	 "B1",
																	 "B2"]);
					await expect(page.locator("#B .id")).toHaveText(["B3",
																	 "B4",
																	 "B5"]);
					await expect(page.locator("li:has(:checked) .id")).toHaveText(["A3"]);
					await expect(page.locator("#moves")).toHaveText("1 move");
				}
			);
			test(
				"reordering a checked group keeps checks tied to card IDs",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					const first = page.locator('[data-item="A1"]');
					const last = page.locator('[data-item="A5"]');
					await first.locator("input").check();
					await last.locator("input").check();
					await last.locator(".title").dragTo(first,
														{targetPosition: {x: 40,
																		  y: 10}});
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "A5",
																	 "A2",
																	 "A3",
																	 "A4"]);
					await expect(first.locator("input")).toBeChecked();
					await expect(last.locator("input")).toBeChecked();
					await expect(page.locator("#moves")).toHaveText("1 move");
				}
			);
			test(
				"dragging a checked card moves visible checks in source order across filtered lists",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					for (const id of ["A5", "A1", "A2", "B3"])
					{
						await page.locator(`[data-item="${id}"] input`).check();
					}

					await page.locator("#search-A").fill("p");
					await page.locator("#search-B").fill("B3");
					await page.locator('[data-item="A5"]').dragTo(page.locator('[data-item="B3"]'),
																  {targetPosition: {x: 40,
																					y: 10}});
					await expect(page.getByRole("status")).toContainText("Moved 2 cards to Selected.");
					await page.locator("#search-A").clear();
					await page.locator("#search-B").clear();
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "A3",
																	 "A4"]);
					await expect(page.locator("#B .id")).toHaveText(["B1",
																	 "B2",
																	 "A2",
																	 "A5",
																	 "B3",
																	 "B4",
																	 "B5"]);
					await expect(page.locator("li:has(:checked) .id")).toHaveText(["A1",
																				   "B3"]);
					await expect(page.locator("#moves")).toHaveText("1 move");
					await expect(page.locator("[data-dragging]")).toHaveCount(0);
				}
			);
			test(
				"a group dropped in place counts as zero moves and an unchecked card moves alone",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					await page.locator('[data-item="B1"] input').check();
					await page.locator('[data-item="B2"] input').check();
					const third = page.locator('[data-item="B3"]');
					await page.locator('[data-item="B1"]').dragTo(third,
																  {targetPosition: {x: 40,
																					y: 10}});
					await expect(page.getByRole("status")).toHaveText("Order unchanged.");
					await expect(page.locator("#moves")).toHaveText("0 moves");
					await third.dragTo(page.locator('[data-item="A1"]'),
									   {targetPosition: {x: 40,
														 y: 10}});
					await expect(page.locator("#A .id")).toHaveText(["B3",
																	 ...available]);
					await expect(page.locator("#B input:checked")).toHaveCount(2);
					await expect(page.locator("#moves")).toHaveText("1 move");
				}
			);
			test(
				"Escape preserves both lists and the next group drag commits once",
				async ({page}) => {
					await page.goto(`/${adapter}/transfer.html`);
					for (const id of ["B1", "B3", "A2"])
					{
						await page.locator(`[data-item="${id}"] input`).check();
					}

					await page.locator('[data-item="B3"] .title').hover();
					const target = await page.locator('[data-item="A2"]').boundingBox();
					if (!target) throw new Error("Card A2 is not visible");

					const x = target.x + 40;
					const y = target.y + 10;
					await page.mouse.down();
					await page.mouse.move(x,
										  y,
										  {steps: 12});
					await page.mouse.move(x + 1,
										  y);
					await expect(page.getByRole("status")).toContainText("Dragging 2 cards.");
					await expect(page.locator("[data-dragging] .id")).toHaveText(["B1",
																				 "B3"]);
					await expect(page.locator(".dndgul-preview")).toBeVisible();
					await page.keyboard.press("Escape");
					await page.mouse.up();
					await expect(page.getByRole("status")).toHaveText("Move cancelled.");
					await expect(page.locator("[data-dragging]")).toHaveCount(0);
					await expect(page.locator(".dndgul-preview")).toHaveCount(0);
					await expect(page.locator("#A .id")).toHaveText(available);
					await expect(page.locator("#B .id")).toHaveText(selected);
					await expect(page.locator("input:checked")).toHaveCount(3);
					await expect(page.locator("#moves")).toHaveText("0 moves");

					await page.locator('[data-item="B3"]').dragTo(page.locator('[data-item="A2"]'),
																  {targetPosition: {x: 40,
																					y: 10}});
					await expect(page.locator("#A .id")).toHaveText(["A1",
																	 "B1",
																	 "B3",
																	 "A2",
																	 "A3",
																	 "A4",
																	 "A5"]);
					await expect(page.locator("#B .id")).toHaveText(["B2",
																	 "B4",
																	 "B5"]);
					await expect(page.locator("li:has(:checked) .id")).toHaveText(["A2"]);
					await expect(page.locator("#moves")).toHaveText("1 move");
					await expect(page.locator(".dndgul-preview")).toHaveCount(0);
					await expect(page.locator("[data-dragging]")).toHaveCount(0);
				}
			);
		}
	);
}
