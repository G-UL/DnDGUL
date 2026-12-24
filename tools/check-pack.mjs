import {execFileSync} from "node:child_process";
import {log} from "node:console";


const output = execFileSync("npm",
							["pack",
							 "--dry-run",
							 "--workspace",
							 "packages",
							 "--json"],
							{encoding: "utf8"});
const required = [
	"dist/index.js",
	"dist/index.d.ts",
	"dist/LICENSE",
	"dist/NOTICE.md",
	"dist/docs/UPSTREAM-LICENSE.txt"
];
for (const {name, files} of JSON.parse(output))
{
	const paths = new Set(files.map((file) => file.path));
	for (const path of required)
	{
		if (!paths.has(path))
		{
			throw new Error(`${name} is missing ${path}`);
		}
	}

	log(`Verified ${name}`);
}
