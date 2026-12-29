import type {IDirective} from "angular";
import type {Id} from "@dndgul/core";
import type {DndController} from "@dndgul/dom";


function
isId(value: unknown): value is Id
{
	return typeof value === "string" ||
		   typeof value === "number" && Number.isFinite(value);
}


export function draggable(): IDirective
{
	return {
		restrict: "A",
		link(scope, element, attributes)
		{
			let disposed = false;
			let release: (() => void) | undefined;

			// Rebind once even when a repeated row changes both IDs in one digest.
			const unwatch = scope.$watchGroup(
				[attributes.dndController,
				 attributes.dndListId,
				 attributes.dndDraggable],
				([controller, listId, itemId]: [DndController | undefined, unknown, unknown]) => {
					const previous = release;
					release = undefined;
					previous?.();
					if (disposed ||
						typeof controller?.registerItem !== "function" ||
						!isId(listId) ||
						!isId(itemId)) return ;

					release = controller.registerItem(element[0]!,
													  listId,
													  itemId);
				}
			);
			const unsubscribe = scope.$on("$destroy",
										  dispose);
			element.on("$destroy",
					   dispose);


			function
			dispose()
			{
				if (disposed) return ;

				disposed = true;
				unwatch();
				unsubscribe();
				element.off("$destroy",
							dispose);
				const previous = release;
				release = undefined;
				previous?.();
			}
		}
	};
}
