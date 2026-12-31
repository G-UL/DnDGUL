import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {defineConfig} from "vite";
import examples from "./vite.config.mjs";

const root = resolve(import.meta.dirname, "examples/react");

export default defineConfig({
	root,
	appType: "mpa",
	base: "./",
	resolve: examples.resolve,
	plugins: [
		{
			name: "react-website",
			transformIndexHtml(html) {
				const page = html.replace(
					/<a href="\.\.\/"><span aria-hidden="true">←<\/span> All examples<\/a>/,
					'<a href="./">Demo home</a>'
				);
				if (page === html) throw new Error("Missing demo navigation");

				return page;
			},
			generateBundle() {
				for (const fileName of ["LICENSE", "NOTICE.md", "docs/UPSTREAM-LICENSE.txt"])
				{
					const source = readFileSync(resolve(import.meta.dirname,
														fileName));
					this.emitFile({type: "asset",
								   fileName, source});
				}

				for (const id of this.getModuleIds())
				{
					if (/(?:node_modules|packages|examples)\/(?:angular(?:js)?|vanilla)\//.test(id))
					{
						throw new Error(`Unexpected website module: ${id}`);
					}
				}
			}
		}
	],
	build: {
		target: "es2022",
		license: {fileName: "THIRD-PARTY.md"},
		rolldownOptions: {
			input: ["index.html",
					"nested.html",
					"transfer.html"].map((page) => resolve(root,
														   page))
		}
	}
});
