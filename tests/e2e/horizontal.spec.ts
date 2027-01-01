import {resolve} from "node:path";
import {build} from "vite";
import {expect,
		test} from "./fixtures";


let board: string;


// Build once per worker. This fixture stays out of the demo and package builds.
test.beforeAll(
	async () => {
		const result = await build({
			configFile: false,
			logLevel: "error",
			define: {"process.env.NODE_ENV": JSON.stringify("production")},
			resolve: {
				alias: {"@g-ul/dnd-core": resolve("packages/core/src/index.ts"),
						"@g-ul/dnd-dom": resolve("packages/dom/src/index.ts")}
			},
			build: {
				write: false,
				rolldownOptions: {
					input: resolve("tests/e2e/horizontal.tsx"),
					output: {format: "iife"}
				}
			}
		});
		if (!("output" in result)) throw new Error("Expected a single horizontal board bundle");

		const entry = result.output.find(file => file.type === "chunk" &&
												 file.isEntry);
		if (!entry ||
			entry.type !== "chunk") throw new Error("Missing horizontal board");

		board = entry.code;
	}
);


for (const adapter of ["vanilla", "react", "angularjs"])
{
	test(
		`${adapter} shows an insertion marker only for allowed item types`,
		async ({page}) => {
			await page.setContent(`
				<style>
					ul {display: flex; height: 64px}
					li {width: 100px; user-select: none}
				</style>
				<main data-adapter="${adapter}" data-restricted></main>
				<output>0</output>`);
			await page.addScriptTag({content: board});
			const rows = page.locator("#A li");
			const target = page.locator("#B");
			const commits = page.locator("output");
			await expect(rows).toHaveText(["4",
										   "5",
										   "6"]);
			// Observe the controller's feedback before drop or dragend clears it.
			await page.evaluate(() => {
				document.addEventListener("dragover",
					event => {
						if (event.target !== document.getElementById("B")) return ;

						const marker = document.querySelector(".dndgul-preview");
						document.body.dataset.feedback = `${event.dataTransfer?.dropEffect} ${!!marker}`;
					}
				);
			});
			const feedback = page.locator("body");
			await rows.nth(1).dragTo(target);
			await expect(feedback).toHaveAttribute("data-feedback",
												   "none false");
			await expect(commits).toHaveText("0");
			await expect(rows).toHaveText(["4",
										   "5",
										   "6"]);
			await expect(target.locator("li")).toHaveCount(0);

			await rows.first().dragTo(target);
			await expect(feedback).toHaveAttribute("data-feedback",
												   "move true");
			await expect(commits).toHaveText("1");
			await expect(rows).toHaveText(["5",
										   "6"]);
			await expect(target.locator("li")).toHaveText(["4"]);
		}
	);

	for (const mode of ["handle", "exclude"])
	{
		test(
			`${adapter} respects ${mode} controls and keeps text fields usable`,
			async ({page}) => {
				await page.setContent(`
					<style>
						ul {display: flex; gap: 12px; padding: 0; height: 64px}
						li {width: 240px; user-select: none}
						input {width: 90px; user-select: text}
						.grip {display: inline-block; padding: 8px}
					</style>
					<main data-adapter="${adapter}" data-controls="${mode}"></main>
					<output>0</output>`);
				await page.addScriptTag({content: board});
				const row = page.locator("#A li").first();
				const field = row.locator("input");
				const target = page.locator("#B");
				const commits = page.locator("output");
				await field.fill("Still editable");
				await field.selectText();
				expect(await field.evaluate((input: HTMLInputElement) =>
					input.value.slice(input.selectionStart!,
									  input.selectionEnd!)
				)).toBe("Still editable");
				await field.dragTo(target);
				await expect(commits).toHaveText("0");
				await expect(field).toHaveValue("Still editable");

				const body = {sourcePosition: {x: 210,
											   y: 36}};
				if (mode === "handle")
				{
					await row.dragTo(target,
									 body);
					await expect(commits).toHaveText("0");
					// The inner handle overrides its excluded parent, including its icon.
					await row.locator(".grip b").dragTo(target);
				}
				else
				{
					await row.locator(".grip b").dragTo(target);
					await expect(commits).toHaveText("0");
					await row.dragTo(target,
									 body);
				}

				await expect(commits).toHaveText("1");
				await expect(target.locator("li")).toHaveText(/4\s*$/);
				await expect(page.locator("#A li")).toHaveCount(2);
			}
		);
	}

	test(
		`${adapter} sorts horizontally and transfers into and out of an empty list`,
		async ({page}) => {
			await page.setContent(`
				<style>
					ul {display: flex; gap: 12px; padding: 0; width: 400px; height: 64px}
					li {width: 100px; height: 64px; list-style: none; user-select: none}
				</style>
				<main data-adapter="${adapter}"></main>
				<output>0</output>`);
			await page.addScriptTag({content: board});
			const first = page.locator("#A li");
			const second = page.locator("#B li");
			const commits = page.locator("output");
			const card = page.getByText("4",
										{exact: true}).and(page.locator("li"));
			// Right half above center and left half below center catch axis mix-ups.
			const after = {targetPosition: {x: 85,
											y: 12}};
			const before = {targetPosition: {x: 15,
											 y: 52}};
			await expect(first).toHaveText(["4",
											"5",
											"6"]);
			await card.dragTo(first.last(),
							  after);
			await expect(first).toHaveText(["5",
											"6",
											"4"]);
			await expect(commits).toHaveText("1");

			await card.dragTo(first.first(),
							  before);
			await expect(first).toHaveText(["4",
											"5",
											"6"]);
			await expect(commits).toHaveText("2");

			await card.dragTo(page.locator("#B"));
			await expect(first).toHaveText(["5",
											"6"]);
			await expect(second).toHaveText(["4"]);
			await expect(commits).toHaveText("3");

			await card.dragTo(first.first(),
							  after);
			await expect(first).toHaveText(["5",
											"4",
											"6"]);
			await expect(second).toHaveCount(0);
			await expect(commits).toHaveText("4");
			await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		}
	);
}
