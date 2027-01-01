import type {IDirective} from "angular";
import type {Id} from "@g-ul/dnd-core";
import type {DndController} from "@g-ul/dnd-dom";


function
isId(value: unknown): value is Id
{
	return typeof value === "string" ||
		   typeof value === "number" &&
				  Number.isFinite(value);
}


export function draggable(): IDirective
{
	return binding("item");
}


export function list(): IDirective
{
	return binding("list");
}


function
binding(kind: "item" | "list"): IDirective
{
	return {
		restrict: "A",
		link(scope,
			 element,
			 attributes)
		{
			let disposed = false;
			let release: (() => void) | undefined;

			// Rebind once even when multiple expressions change in one digest.
			const unwatch = scope.$watchGroup(
				[attributes.dndController,
				 kind === "item" ?
				 attributes.dndListId :
				 attributes.dndList,
				 kind === "item" ?
				 attributes.dndDraggable :
				 attributes.dndOrientation],
				([controller, listId, value]: [DndController | undefined, unknown, unknown]) => {
					const previous = release;
					release = undefined;
					previous?.();
					if (disposed ||
						!isId(listId)) return ;

					if (kind === "item")
					{
						if (typeof controller?.registerItem !== "function" ||
							!isId(value)) return ;

						release = controller.registerItem(element[0]!,
														  listId,
														  value);

						return ;
					}

					const orientation = value === undefined ?
										"vertical" :
										value;
					if (typeof controller?.registerList !== "function" ||
						(orientation !== "vertical" &&
						 orientation !== "horizontal")) return ;

					release = controller.registerList(element[0]!,
													  listId,
													  orientation);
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
