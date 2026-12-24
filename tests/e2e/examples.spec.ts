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

			await page.getByRole("link",
								 {name: "All examples"}).click();
			await expect(page).toHaveURL("/");
			await expect(page.getByRole("navigation",
										{name: "Adapters"})).toBeVisible();
		}
	);
}
