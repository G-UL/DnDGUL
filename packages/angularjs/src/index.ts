import type {IAngularStatic,
			 IModule} from "angular";
import {draggable,
		list} from "./directives.js";


export {createDndController} from "./controller.js";


const name = "dndgul";
const registered = new WeakSet<IModule>();


/** Register before bootstrap and use the returned name in the app's dependencies. */
export function registerDnd(angular: Pick<IAngularStatic, "module">): "dndgul"
{
	// Passing a dependency array to angular.module replaces an existing module.
	let existing: IModule;
	try
	{
		existing = angular.module(name);
	}
	catch (error)
	{
		if (!(error instanceof Error) ||
			!error.message.startsWith("[$injector:nomod]")) throw error;

		const adapter = angular.module(name,
									   []);
		adapter.directive("dndDraggable",
						  draggable);
		adapter.directive("dndList",
						  list);
		registered.add(adapter);
		return name;
	}

	if (!registered.has(existing)) throw new Error("AngularJS module dndgul is already in use");

	return name;
}
