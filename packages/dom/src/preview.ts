import type {DropIntent,
			 Id} from "@dndgul/core";
import type {Binding} from "./controller.js";
import type {DragSession} from "./index.js";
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


export function createPreview(
	bindings: ReadonlyMap<Element, Binding>,
	onPreview: ((intent: DropIntent | null) => void) | undefined
)
{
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
	over(list: HTMLElement,
		 event: DragEvent,
		 session: DragSession)
	{
		const target = bindings.get(list);
		if (target?.kind !== "list") return ;

		const hit = hitTest(list,
							bindings,
							event);
		if (!hit ||
			!event.dataTransfer) return clear();

		const {sourceListId, itemIds, allowedEffects} = session;
		const copy = allowedEffects.includes("copy") &&
					 (!allowedEffects.includes("move") ||
					  event.ctrlKey ||
					  event.altKey);
		const effect = copy ?
					   "copy" :
					   "move";
		event.preventDefault();
		event.dataTransfer.dropEffect = effect;

		const targetListId = target.listId;
		const {slot, edge} = hit;
		if (current?.targetListId !== targetListId ||
			current.slot !== slot ||
			current.effect !== effect)
		{
			current = Object.freeze({sourceListId,
									 itemIds,
									 targetListId,
									 slot,
									 effect});
			onPreview?.(current);
		}

		if (onPreview) return ;

		const rect = list.getBoundingClientRect();
		const horizontal = target.orientation === "horizontal";
		marker ??= createMarker(list.ownerDocument);
		const {style} = marker;
		style.left = `${horizontal ? (edge ?? rect.left) - 1 : rect.left}px`;
		style.top = `${horizontal ? rect.top : (edge ?? rect.top) - 1}px`;
		style.width = horizontal ? "2px" : `${rect.width}px`;
		style.height = horizontal ? `${rect.height}px` : "2px";
	}


	function
	leave(this: HTMLElement,
		  event: DragEvent)
	{
		if (event.relatedTarget &&
			"nodeType" in event.relatedTarget &&
			this.contains(event.relatedTarget as Node)) return ;

		clear(bindings.get(this)?.listId);
	}


	return {over,
			leave,
			clear};
}
