import type {ControllerOptions} from "./index.js";


/** Only arm the row for an eligible press. Native dragstart targets the row,
 * so its event alone cannot identify the child where the gesture began. */
export function createDragOrigin(
	bindings: ReadonlyMap<HTMLElement, unknown>,
	{handle, noDrag}: Pick<ControllerOptions<unknown, unknown>, "handle" | "noDrag">
)
{
	let armed: HTMLElement |
			   undefined;


	function
	reset()
	{
		if (!armed) return ;

		const document = armed.ownerDocument;
		armed.draggable = false;
		armed = undefined;
		document.removeEventListener("pointerup",
									 reset,
									 true);
		document.removeEventListener("pointercancel",
									 reset,
									 true);
		document.defaultView?.removeEventListener("blur",
												  reset);
	}


	function
	press(event: PointerEvent)
	{
		if (event.button !== 0 ||
			!event.isPrimary) return ;

		reset();
		const row = event.currentTarget as HTMLElement;
		let foundHandle = false;
		for (const target of event.composedPath())
		{
			const node = target as HTMLElement;
			if (node.nodeType !== 1) continue;

			// A nested list or item owns its own gesture.
			if (node !== row &&
				bindings.has(node)) return ;

			if (!foundHandle)
			{
				if (noDrag &&
					node.matches(noDrag)) return ;

				if (handle &&
					node.matches(handle)) foundHandle = true;
			}

			if (node === row) break;
		}

		if (handle !== undefined &&
			!foundHandle) return ;

		armed = row;
		row.draggable = true;
		const document = row.ownerDocument;
		document.addEventListener("pointerup",
								  reset,
								  true);
		document.addEventListener("pointercancel",
								  reset,
								  true);
		document.defaultView?.addEventListener("blur",
											   reset);
	}


	return {
		reset,
		attach(element: HTMLElement)
		{
			element.draggable = false;
			element.addEventListener("pointerdown",
									 press,
									 true);
		},
		accepts: (element: HTMLElement) => armed === element,
		detach(element: HTMLElement)
		{
			element.removeEventListener("pointerdown",
										press,
										true);
			if (armed === element) reset();
		}
	};
}
