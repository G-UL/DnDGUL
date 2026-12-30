import {expect,
		test} from "./fixtures";


const adapters = [
	{name: "Vanilla JS",
	 path: "/vanilla/"},
	{name: "React",
	 path: "/react/"},
	{name: "AngularJS",
	 path: "/angularjs/"}
];


for (const {name, path} of adapters)
{
	test(
		`navigate to ${name} and back to the example index`,
		async ({page}) => {
			await page.goto("/");
			await page.getByRole("link",
								 {name,
								  exact: true}).click();
			await expect(page).toHaveURL(path);
			await expect(page.getByRole("heading",
										{level: 1})).toHaveText(name);
			if ("AngularJS" === name)
				await expect(page.locator("#version")).toHaveText("1.8.3");
			else
				expect(await page.evaluate(() => "angular" in window)).toBe(false);

			await page.getByRole("link",
								 {name: "All examples"}).click();
			await expect(page).toHaveURL("/");
			await expect(page.getByRole("navigation",
										{name: "Adapters"})).toBeVisible();
		}
	);
}
test(
	"the embedded React demos load assets and navigate under a website subpath",
	async ({page}) => {
		// Serve the preview build below a prefix without changing the frame's URLs.
		await page.goto("/");
		await page.route(
			"**/demos/dndgul/**",
			async route => {
				const url = new URL(route.request().url());
				url.pathname = url.pathname.slice("/demos/dndgul".length);
				const response = await route.fetch({url: url.href});
				await route.fulfill({response});
			}
		);
		await page.setContent('<iframe title="DnDGUL" src="/demos/dndgul/react/" width="1000" height="800"></iframe>');
		const frame = page.frameLocator('iframe[title="DnDGUL"]');
		await expect(frame.locator(".board")).toHaveCSS("display",
														"grid");
		await frame.getByRole("button",
							  {name: "Move A2 to List B"}).click();
		await expect(frame.locator("#B .id").last()).toHaveText("A2");
		await frame.getByRole("link",
							  {name: "Nested lists"}).click();
		await expect(frame.getByLabel("Item number")).toHaveValue("13");
		await frame.getByRole("link",
							  {name: "Transfer lists"}).click();
		await frame.getByRole("button",
							  {name: "Add All"}).click();
		await expect(frame.locator("#B li")).toHaveCount(10);
		await frame.getByRole("link",
							  {name: "Types"}).click();
		await expect(frame.locator('[data-item="N1"] .transfer')).toBeDisabled();
		await frame.locator('[data-item="T1"] .transfer').click();
		await expect(frame.locator("#B .id").last()).toHaveText("T1");
		await frame.getByRole("link",
							  {name: "Advanced"}).click();
		await frame.getByRole("button",
							  {name: "Copy T1"}).click();
		await expect(frame.locator("#B .id")).toHaveText("C1");
		await frame.getByRole("link",
							  {name: "All examples"}).click();
		await expect(frame.getByRole("navigation",
									 {name: "Adapters"})).toBeVisible();
		expect(page.frames().find(child => child.parentFrame())?.url()).toMatch(/\/demos\/dndgul\/$/);
	}
);
