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
				alias: {"@dndgul/core": resolve("packages/core/src/index.ts"),
						"@dndgul/dom": resolve("packages/dom/src/index.ts")}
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
			await expect(first).toHaveText(["4", "5", "6"]);
			await card.dragTo(first.last(),
							  after);
			await expect(first).toHaveText(["5", "6", "4"]);
			await expect(commits).toHaveText("1");

			await card.dragTo(first.first(),
							  before);
			await expect(first).toHaveText(["4", "5", "6"]);
			await expect(commits).toHaveText("2");

			await card.dragTo(page.locator("#B"));
			await expect(first).toHaveText(["5", "6"]);
			await expect(second).toHaveText(["4"]);
			await expect(commits).toHaveText("3");

			await card.dragTo(first.first(),
							  after);
			await expect(first).toHaveText(["5", "4", "6"]);
			await expect(second).toHaveCount(0);
			await expect(commits).toHaveText("4");
			await expect(page.locator(".dndgul-preview")).toHaveCount(0);
		}
	);
}
