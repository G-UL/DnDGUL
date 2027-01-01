import {resolve} from "node:path";
import {defineConfig} from "vite";


const root = resolve(import.meta.dirname,
					 "examples");

export default defineConfig({
	root,
	appType: "mpa",
	base: "./",
	// The development server and browser test image start without built packages.
	resolve: {
		alias: {
			"@g-ul/dnd-angularjs": resolve(root,
										   "../packages/angularjs/src/index.ts"),
			"@g-ul/dnd-core": resolve(root,
									  "../packages/core/src/index.ts"),
			"@g-ul/dnd-dom": resolve(root,
									 "../packages/dom/src/index.ts"),
			"@g-ul/dnd-react": resolve(root,
									   "../packages/react/src/index.ts"),
			"@g-ul/dnd-vanilla": resolve(root,
										 "../packages/vanilla/src/index.ts")
		}
	},
	build: {
		target: "es2022",
		rolldownOptions: {
			input: [
				"index.html",
				"vanilla/index.html",
				"vanilla/nested.html",
				"vanilla/transfer.html",
				"react/index.html",
				"react/nested.html",
				"react/transfer.html",
				"angularjs/index.html",
				"angularjs/nested.html",
				"angularjs/transfer.html"
			].map((page) => resolve(root,
									page))
		}
	}
});
