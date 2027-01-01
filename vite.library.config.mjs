import {readFileSync} from "node:fs";
import {URL} from "node:url";
import {defineConfig} from "vite";

export default defineConfig({
	plugins: [
		{
			name: "package-notices",
			generateBundle()
			{
				for (const fileName of ["LICENSE", "NOTICE.md", "docs/UPSTREAM-LICENSE.txt"])
				{
					const source = readFileSync(new URL(fileName,
														import.meta.url));
					this.emitFile({type: "asset",
								   fileName,
								   source});
				}
			}
		}
	],
	build: {
		target: "es2022",
		lib: {
			entry: "src/index.ts",
			formats: ["es"],
			fileName: () => "index.js"
		},
		rolldownOptions: {
			external: [/^@g-ul\/dnd-/,
					   /^react(?:-dom)?(?:\/|$)/,
					   /^angular(?:\/|$)/]
		}
	}
});
