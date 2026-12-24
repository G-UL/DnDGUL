import {resolve} from "node:path";
import {defineConfig} from "vite";

const root = resolve(import.meta.dirname, "examples");

export default defineConfig({
	root,
	appType: "mpa",
	base: "./",
	build: {
		target: "es2022",
		rolldownOptions: {
			input: [
				"index.html",
				"vanilla/index.html",
				"react/index.html",
				"angularjs/index.html"
			].map((page) => resolve(root, page))
		}
	}
});
