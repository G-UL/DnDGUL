import type {Id} from "@g-ul/dnd-core";
import type {Binding} from "./controller.js";


/** Follow DOM order through wrappers, stopping at registered items and lists. */
function*
listItems(element: Element,
		  listId: Id,
		  bindings: ReadonlyMap<Element, Binding>): Generator<Element>
{
	for (const child of element.children)
	{
		const binding = bindings.get(child);
		if (!binding) yield* listItems(child,
									   listId,
									   bindings);
		else if (binding.kind === "item" &&
				 binding.listId === listId) yield child;
	}
}


/** Return the insertion boundary before source removal, in viewport coordinates. */
export function hitTest(
	list: Element,
	bindings: ReadonlyMap<Element, Binding>,
	pointer: Pick<DragEvent, "clientX" | "clientY">
): {slot: number, edge: number | undefined} | undefined
{
	const target = bindings.get(list);
	if (target?.kind !== "list") return ;

	const horizontal = target.orientation === "horizontal";
	const position = horizontal ?
					 pointer.clientX :
					 pointer.clientY;
	if (!Number.isFinite(position)) return ;

	let slot = 0;
	let edge: number | undefined;
	for (const child of listItems(list,
								  target.listId,
								  bindings))
	{
		const rect = child.getBoundingClientRect();
		const start = horizontal ?
					  rect.left :
					  rect.top;
		const size = horizontal ?
					 rect.width :
					 rect.height;
		if (position < start + size / 2)
		{
			// Center the marker in the gap without a second layout pass.
			edge = edge === undefined ?
				   start :
				   (edge + start) / 2;
			break;
		}

		edge = start + size;
		slot++;
	}

	return {slot,
			edge};
}
