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
	"README.md",
	"dist/index.js",
	"dist/index.d.ts",
	"dist/LICENSE",
	"dist/NOTICE.md",
	"dist/docs/UPSTREAM-LICENSE.txt"
];
const archives = JSON.parse(output);
const expected = new Set(["@g-ul/dnd-core",
						  "@g-ul/dnd-dom",
						  "@g-ul/dnd-vanilla",
						  "@g-ul/dnd-react",
						  "@g-ul/dnd-angularjs"]);
const release = archives[0]?.version;
for (const {name, version, files} of archives)
{
	if (!expected.delete(name) ||
		version !== release) throw new Error(`Unexpected package ${name}@${version}`);

	const paths = new Set(files.map((file) => file.path));
	for (const path of required)
	{
		if (!paths.has(path))
		{
			throw new Error(`${name} is missing ${path}`);
		}
	}

	log(`Verified ${name}@${version}`);
}

if (expected.size) throw new Error(`Missing packages: ${[...expected].join(", ")}`);
