import type {Id} from "@dndgul/core";
import type {ControllerOptions,
			 DndController} from "./index.js";


type Binding = | {readonly kind: "list",
				  readonly listId: Id,
				  readonly orientation: "vertical" | "horizontal"}
			   | {readonly kind: "item",
				  readonly listId: Id,
				  readonly itemId: Id};


/** Create one independent scope for lists that can exchange items. */
export function createController<List, Item>(
	options: ControllerOptions<List, Item>
): DndController
{
	// Only drag sessions need the model and callbacks. Registration stays passive.
	void options;
	const bindings = new Map<HTMLElement, Binding>();
	const lists = new Map<Id, HTMLElement>();
	const items = new Map<Id, HTMLElement>();
	let disposed = false;


	function
	register(element: HTMLElement,
			 binding: Binding)
	{
		if (disposed) throw new Error("Controller is disposed");
		if (bindings.has(element)) throw new Error("Element is already registered");

		const isList = binding.kind === "list";
		const elements = isList ?
						 lists :
						 items;
		const id = isList ?
				   binding.listId :
				   binding.itemId;
		if (elements.has(id)) throw new Error(`Duplicate ${binding.kind} ID: ${id}`);

		bindings.set(element,
					 binding);
		elements.set(id,
					 element);

		return () => {
			// An old cleanup must never unregister a replacement binding.
			if (bindings.get(element) !== binding) return ;
			bindings.delete(element);
			elements.delete(id);
		};
	}


	return {
		registerList: (element, listId, orientation = "vertical") =>
			register(element,
					 {kind: "list",
					  listId,
					  orientation}),
		registerItem: (element, listId, itemId) =>
			register(element,
					 {kind: "item",
					  listId,
					  itemId}),
		dispose: () => {
			if (disposed) return ;

			disposed = true;
			bindings.clear();
			lists.clear();
			items.clear();
		}
	};
}
