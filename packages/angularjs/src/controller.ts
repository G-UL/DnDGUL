import type {IScope} from "angular";
import {createController,
		type ControllerOptions,
		type DndController} from "@g-ul/dnd-dom";


/** Share one controller across the lists owned by an AngularJS board scope. */
export function createDndController<List, Item>(
	scope: Pick<IScope, "$evalAsync" | "$on">,
	options: ControllerOptions<List, Item>
): DndController
{
	let disposed = false;


	function
	notify<Args extends unknown[]>(callback: (...args: Args) => void)
	{
		return (...args: Args) => {
			try
			{
				// Commit before onEnd and before another drag reads the snapshot.
				callback(...args);
			}
			finally
			{
				if (!disposed) scope.$evalAsync();
			}
		};
	}


	const controller = createController<List, Item>({
		...options,
		...options.onStart && {onStart: notify(options.onStart)},
		...options.onPreview && {onPreview: notify(options.onPreview)},
		onCommit: notify(options.onCommit),
		...options.onEnd && {onEnd: notify(options.onEnd)}
	});
	const unsubscribe = scope.$on("$destroy",
								  dispose);


	function
	dispose()
	{
		if (disposed) return ;

		disposed = true;
		unsubscribe();
		controller.dispose();
	}


	return {registerList: controller.registerList,
			registerItem: controller.registerItem,
			dispose};
}
