import {prepareDrop,
		type DropIntent,
		type Id} from "@g-ul/dnd-core";
import type {Binding} from "./controller.js";
import type {ControllerOptions,
			 DragSession} from "./index.js";
import {hitTest} from "./hit-test.js";


/** Keep the marker outside the list so it cannot affect layout or item order. */
function
createMarker(document: Document)
{
	const line = document.createElement("div");
	line.className = "dndgul-preview";
	line.setAttribute("aria-hidden",
					  "true");
	Object.assign(line.style,
				  {position: "fixed",
				   pointerEvents: "none",
				   zIndex: "2147483647",
				   backgroundColor: "var(--dndgul-preview-color, Highlight)"});
	document.body.append(line);

	return line;
}


/** Recompute from the current event for both preview and final drop. */
function
measure(
	list: HTMLElement,
	bindings: ReadonlyMap<Element, Binding>,
	event: DragEvent,
	session: DragSession
)
{
	const target = bindings.get(list);
	if (target?.kind !== "list") return ;

	const hit = hitTest(list,
						bindings,
						event);
	if (!hit) return ;

	const {sourceListId, itemIds, allowedEffects} = session;
	const copy = allowedEffects.includes("copy") &&
				 (!allowedEffects.includes("move") ||
				  event.ctrlKey ||
				  event.altKey);
	const intent: DropIntent = Object.freeze({sourceListId,
											  itemIds,
											  targetListId: target.listId,
											  slot: hit.slot,
											  effect: copy ?
													  "copy" :
													  "move"});

	return {list,
			intent,
			edge: hit.edge,
			horizontal: target.orientation === "horizontal"};
}


function
parentList(list: HTMLElement,
		   bindings: ReadonlyMap<Element, Binding>)
{
	for (let node = list.parentElement; node; node = node.parentElement)
	{
		if (bindings.get(node)?.kind === "list") return node;
	}
}


/** Only a permissions veto can fall back to another registered list. */
export function resolveDrop<List, Item>(
	list: HTMLElement,
	bindings: ReadonlyMap<Element, Binding>,
	event: DragEvent,
	session: DragSession,
	options: ControllerOptions<List, Item>
)
{
	const snapshot = options.getSnapshot();
	let node: HTMLElement | undefined = list;
	while (node)
	{
		const hit = measure(node,
							bindings,
							event,
							session);
		if (!hit) return {ok: false,
						  reason: "invalid-slot"} as const;

		const prepared = prepareDrop(snapshot,
									 hit.intent,
									 options.model);
		if (prepared.ok) return {ok: true,
								 hit,
								 plan: prepared.plan} as const;
		if (prepared.reason !== "forbidden") return prepared;

		node = parentList(node,
						  bindings);
	}

	return {ok: false,
			reason: "forbidden"} as const;
}


export function createPreview<List, Item>(
	bindings: ReadonlyMap<Element, Binding>,
	options: ControllerOptions<List, Item>
)
{
	const {onPreview} = options;
	let current: DropIntent | undefined;
	let marker: HTMLElement | undefined;


	function
	clear(listId?: Id)
	{
		if (!current ||
			(listId !== undefined &&
			 current.targetListId !== listId)) return ;

		current = undefined;
		marker?.remove();
		marker = undefined;
		onPreview?.(null);
	}


	function
	over(element: HTMLElement,
		 event: DragEvent,
		 session: DragSession)
	{
		if (!event.dataTransfer) return clear();

		// Claim the event once, even when the deepest target is a cycle.
		event.preventDefault();
		let drop: ReturnType<typeof measure>;
		const {children, rules} = options.model;
		if (rules ||
			children ||
			parentList(element,
					   bindings))
		{
			const resolved = resolveDrop(element,
										 bindings,
										 event,
										 session,
										 options);
			if (resolved.ok) drop = resolved.hit;
		}
		else drop = measure(element,
							bindings,
							event,
							session);
		if (!drop)
		{
			event.dataTransfer.dropEffect = "none";
			return clear();
		}

		const {list, intent, edge, horizontal} = drop;
		const {targetListId, slot, effect} = intent;
		event.dataTransfer.dropEffect = effect;
		if (current?.targetListId !== targetListId ||
			current.slot !== slot ||
			current.effect !== effect)
		{
			current = intent;
			onPreview?.(current);
		}

		if (onPreview) return ;

		const rect = list.getBoundingClientRect();
		marker ??= createMarker(list.ownerDocument);
		const {style} = marker;
		style.left = `${horizontal ? (edge ?? rect.left) - 1 : rect.left}px`;
		style.top = `${horizontal ? rect.top : (edge ?? rect.top) - 1}px`;
		style.width = horizontal ?
					  "2px" :
					  `${rect.width}px`;
		style.height = horizontal ?
					   `${rect.height}px` :
					   "2px";
	}


	return {over,
			clear};
}
