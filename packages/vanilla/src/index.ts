import type {Id} from "@g-ul/dnd-core";
import {createController,
		type ControllerOptions} from "@g-ul/dnd-dom";


export interface ListBinding
{
	readonly element: HTMLElement;
	readonly listId: Id;
	readonly orientation?: "vertical" | "horizontal";
	readonly items: readonly {readonly element: HTMLElement,
							  readonly itemId: Id}[];
}


export interface VanillaOptions<List, Item> extends ControllerOptions<List, Item>
{
	readonly lists: readonly ListBinding[];
}


export interface VanillaDnd
{
	/** Supply the complete set of bindings after rendering. */
	readonly update: (lists: readonly ListBinding[]) => void;
	readonly dispose: () => void;
}


type Binding = | {listId: Id, orientation: "vertical" | "horizontal"}
			   | {listId: Id, itemId: Id};


/** Validate the whole render before releasing any existing registrations. */
function
collect(lists: readonly ListBinding[])
{
	const bindings = new Map<HTMLElement, Binding>();
	const listIds = new Set<Id>();
	const itemIds = new Set<Id>();
	for (const {element, listId, orientation = "vertical", items} of lists)
	{
		if (listIds.has(listId)) throw new Error(`Duplicate list ID: ${listId}`);
		if (bindings.has(element)) throw new Error("Element is already registered");

		listIds.add(listId);
		bindings.set(element,
					 {listId,
					  orientation});
		for (const item of items)
		{
			if (itemIds.has(item.itemId)) throw new Error(`Duplicate item ID: ${item.itemId}`);
			if (bindings.has(item.element)) throw new Error("Element is already registered");

			itemIds.add(item.itemId);
			bindings.set(item.element,
						 {listId,
						  itemId: item.itemId});
		}
	}

	return bindings;
}


function
matches(previous: Binding,
		next: Binding)
{
	if (previous.listId !== next.listId) return false;

	return "itemId" in previous ?
		   "itemId" in next && previous.itemId === next.itemId :
		   "orientation" in next && previous.orientation === next.orientation;
}


/** Bind caller-rendered elements to a single drag scope. */
export function attachDnd<List, Item>(
	{lists, ...options}: VanillaOptions<List, Item>
): VanillaDnd
{
	const controller = createController(options);
	const attached = new Map<HTMLElement, {binding: Binding, release: () => void}>();
	let disposed = false;
	let revision = 0;


	function
	dispose()
	{
		if (disposed) return ;

		disposed = true;
		attached.clear();
		controller.dispose();
	}


	function
	update(lists: readonly ListBinding[])
	{
		if (disposed) throw new Error("Vanilla adapter is disposed");

		const next = collect(lists);
		const current = ++revision;
		for (const [element, registration] of attached)
		{
			const binding = next.get(element);
			if (binding &&
				matches(registration.binding,
						binding)) continue;

			attached.delete(element);
			registration.release();
			// Cancelling a drag can trigger another render from onEnd.
			if (disposed ||
				current !== revision) return ;
		}

		for (const [element, binding] of next)
		{
			if (attached.has(element)) continue;

			const release = "itemId" in binding ?
							controller.registerItem(element,
													binding.listId,
													binding.itemId) :
							controller.registerList(element,
													binding.listId,
													binding.orientation);
			attached.set(element,
						 {binding,
						  release});
		}
	}


	try
	{
		update(lists);
	}
	catch (error)
	{
		dispose();
		throw error;
	}

	return {update,
			dispose};
}
