import {defineConfig} from "vitest/config";
import {resolve} from "node:path";


export default defineConfig({
	// Unit tests run before the workspace packages are built.
	resolve: {
		alias: {
			"@g-ul/dnd-core": resolve(import.meta.dirname,
									  "packages/core/src/index.ts"),
			"@g-ul/dnd-dom": resolve(import.meta.dirname,
								     "packages/dom/src/index.ts")
		}
	},
	test: {
		environment: "node",
		include: ["tests/unit/**/*.test.ts"]
	}
});
