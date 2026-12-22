import js from "@eslint/js";
import {defineConfig, globalIgnores} from "eslint/config";
import tseslint from "./tools/lint/index.js";

export default defineConfig([
	globalIgnores([
		"**/dist/**",
		"**/coverage/**",
		"**/playwright-report/**",
		"**/test-results/**"
	]),
	js.configs.recommended,
	{
		files: ["**/*.jsx"],
		languageOptions: {parserOptions: {ecmaFeatures: {jsx: true}}}
	},
	{
		files: ["**/*.{ts,tsx,mts,cts}"],
		extends: [tseslint.configs.recommended]
	},
	{
		// Compile-time assertions deliberately declare unused types and values.
		files: ["tests/types/*.ts"],
		rules: {"@typescript-eslint/no-unused-vars": "off"}
	}
]);
