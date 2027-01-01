import {createController} from "@g-ul/dnd-dom";
import {useLayoutEffect,
		useMemo,
		useRef} from "react";
import type {DndBindings,
			 UseDndOptions} from "./index.js";
import {createRefs} from "./refs.js";


function
createBindings<List, Item>(
	read: () => UseDndOptions<List, Item>,
	customPreview: boolean,
	handle: string | undefined,
	noDrag: string | undefined
): DndBindings
{
	function
	connect()
	{
		return createController<List, Item>({
			...handle !== undefined &&
			{handle},
			...noDrag !== undefined &&
			{noDrag},
			get model() {return read().model;},
			getSnapshot: () => read().value,
			getSelection: (listId, itemId) => read().getSelection?.(listId,
																	itemId) ??
											  [itemId],
			onStart: session => read().onStart?.(session),
			onCommit: commit => read().onCommit(commit),
			onEnd: (session, outcome) => read().onEnd?.(session,
														outcome),
			// Omitting the callback enables the DOM controller's default marker.
			...(customPreview ?
				{onPreview: intent => read().onPreview?.(intent)} :
				{})
		});
	}

	return createRefs(connect);
}


/** Share a controlled snapshot across all lists rendered by this hook. */
export function useDnd<List, Item>(
	options: UseDndOptions<List, Item>
): DndBindings
{
	const latest = useRef(options);
	const customPreview = !!options.onPreview;
	useLayoutEffect(
		() => {
			latest.current = options;
		}
	);

	return useMemo(
		() => createBindings(() => latest.current,
							 customPreview,
							 options.handle,
							 options.noDrag),
		[customPreview,
		 options.handle,
		 options.noDrag]
	);
}
