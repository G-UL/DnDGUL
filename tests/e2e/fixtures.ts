import {test as base} from "@playwright/test";
import {mkdir,
		mkdtemp,
		rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";


export {expect} from "@playwright/test";


export const test = base.extend({
	launchOptions: async (
			{browserName,
			 launchOptions},
			use
		) => {
			if (process.platform !== "darwin" ||
				browserName !== "firefox")
			{
				return use(launchOptions);
			}

			// Isolate Firefox app data on macOS (microsoft/playwright#42768).
			const home = await mkdtemp(join(tmpdir(),
											"dndgul-firefox-"));
			try
			{
				// Create these before macOS assigns deletion protection to new
				// home folders.
				await mkdir(join(home,
								 "Downloads"));
				await mkdir(join(home,
								 "Library",
								 "Application Support"),
							{recursive: true});
				const env = {...process.env,
							 ...launchOptions.env,
							 HOME: home,
							 CFFIXED_USER_HOME: home};
				await use({...launchOptions,
						   env});
			}
			finally
			{
				await rm(home,
						 {recursive: true,
						  force: true});
			}
		}
	}
);
