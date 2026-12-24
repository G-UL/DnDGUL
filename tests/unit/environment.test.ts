import {expect,
		test} from "vitest";


test(
	"core tests run without a browser DOM",
	() => {
		expect(globalThis).not.toHaveProperty("window");
		expect(globalThis).not.toHaveProperty("document");
	}
);
