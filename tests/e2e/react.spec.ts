import {resolve} from "node:path";
import {build} from "vite";
import {expect,
		test} from "./fixtures";


let board: string;


// Bundle the test board in memory so it stays out of the public examples.
test.beforeAll(
	async () => {
		const result = await build({
			configFile: false,
			define: {"process.env.NODE_ENV": JSON.stringify("development")},
			logLevel: "error",
			resolve: {
				alias: {"@g-ul/dnd-core": resolve("packages/core/src/index.ts"),
						"@g-ul/dnd-dom": resolve("packages/dom/src/index.ts")}
			},
			build: {
				write: false,
				rolldownOptions: {
					input: resolve("tests/e2e/controlled.tsx"),
					output: {format: "iife"}
				}
			}
		});
		if (!("output" in result)) throw new Error("Expected a single React bundle");

		const entry = result.output.find(file => file.type === "chunk" && file.isEntry);
		if (!entry || entry.type !== "chunk") throw new Error("Missing React test board");

		board = entry.code;
	}
);
test.beforeEach(
	async ({page}) => {
		await page.addScriptTag({content: board});
	}
);
test(
	"React commits the edited card once using the latest callback",
	async ({page}) => {
		await page.locator("#A li").dragTo(page.locator("#B"));
		await expect(page.locator("#A li")).toHaveCount(0);
		await expect(page.locator("#B li")).toHaveText(["Edited"]);
		await expect(page.locator("output")).toHaveText("commit Edited, committed open");
	}
);
test(
	"React cancels a drag over a newly locked target without losing the edit",
	async ({page}) => {
		await page.getByRole("checkbox").check();
		await page.locator("#A li").dragTo(page.locator("#B"));
		// With dropEffect set to none, the browser ends the drag without a drop.
		await expect(page.locator("output")).toHaveText("cancelled locked");
		await expect(page.locator("#A li")).toHaveText(["Edited"]);
		await expect(page.locator("#B li")).toHaveCount(0);
	}
);
test(
	"StrictMode cancels one active drag on remount and the new board commits once",
	async ({page}) => {
		const remount = page.getByRole("button",
									   {name: "Remount"});
		await expect(remount).toHaveAttribute("data-attachments",
											  "2");
		const source = page.locator("#A li");
		const target = page.locator("#B");
		const marker = page.locator(".dndgul-preview");
		const events = page.locator("output");
		const previous = await source.elementHandle();
		await source.hover();
		const box = await target.boundingBox();
		if (!box) throw new Error("List B is not visible");

		const x = box.x + box.width / 2;
		const y = box.y + box.height / 2;
		await page.mouse.down();
		await page.mouse.move(x,
							  y,
							  {steps: 12});
		await page.mouse.move(x + 1,
							  y);
		await expect(marker).toBeVisible();

		// Trigger React's unmount while the mouse is still held over list B.
		await remount.dispatchEvent("click");
		await expect(events).toHaveText("cancelled open");
		await expect(marker).toHaveCount(0);
		expect(await previous.getAttribute("draggable")).toBeNull();
		await page.mouse.up();
		await expect(source).toHaveText("Original");
		await source.dragTo(target);
		await expect(events).toHaveText("cancelled open, commit Edited, committed open");
		await expect(page.locator("#B li")).toHaveText(["Edited"]);
		await expect(marker).toHaveCount(0);
	}
);
