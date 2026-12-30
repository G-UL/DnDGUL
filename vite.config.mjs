import {resolve} from "node:path";
import {defineConfig} from "vite";

const root = resolve(import.meta.dirname, "examples");

export default defineConfig({
	root,
	appType: "mpa",
	base: "./",
	// The development server and browser test image start without built packages.
	resolve: {
		alias: {
			"@dndgul/angularjs": resolve(root, "../packages/angularjs/src/index.ts"),
			"@dndgul/core": resolve(root, "../packages/core/src/index.ts"),
			"@dndgul/dom": resolve(root, "../packages/dom/src/index.ts"),
			"@dndgul/react": resolve(root, "../packages/react/src/index.ts"),
			"@dndgul/vanilla": resolve(root, "../packages/vanilla/src/index.ts")
		}
	},
	build: {
		target: "es2022",
		rolldownOptions: {
			input: [
				"index.html",
				"vanilla/index.html",
				"vanilla/nested.html",
				"vanilla/types.html",
				"vanilla/advanced.html",
				"vanilla/transfer.html",
				"react/index.html",
				"react/nested.html",
				"react/types.html",
				"react/advanced.html",
				"react/transfer.html",
				"angularjs/index.html",
				"angularjs/nested.html",
				"angularjs/types.html",
				"angularjs/advanced.html",
				"angularjs/transfer.html"
			].map((page) => resolve(root, page))
		}
	}
});
