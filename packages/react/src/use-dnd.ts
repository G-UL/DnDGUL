import type {Id} from "@dndgul/core";
import {createController,
		type DndController} from "@dndgul/dom";
import {useLayoutEffect,
		useMemo,
		useRef,
		type RefCallback} from "react";
import type {DndBindings,
			 UseDndOptions} from "./index.js";


type Registration = {owner: Id,
					 ref: RefCallback<HTMLElement>};


function
createBindings<List, Item>(
	read: () => UseDndOptions<List, Item>,
	customPreview: boolean
): DndBindings
{
	const lists = new Map<Id, Registration>();
	const items = new Map<Id, Registration>();
	let controller: DndController | undefined;


	function
	connect()
	{
		return createController<List, Item>({
			get model() {return read().model;},
			getSnapshot: () => read().value,
			getSelection: (listId, itemId) => read().getSelection?.(listId,
																	itemId) ?? [itemId],
			onStart: session => read().onStart?.(session),
			onCommit: commit => read().onCommit(commit),
			onEnd: (session, outcome) => read().onEnd?.(session,
														outcome),
			// Omitting the callback enables the DOM controller's default marker.
			...(customPreview ? {onPreview: intent => read().onPreview?.(intent)} : {})
		});
	}


	function
	bind(registry: Map<Id, Registration>,
		 id: Id,
		 owner: Id,
		 register: (scope: DndController, element: HTMLElement) => () => void)
	{
		const existing = registry.get(id);
		if (existing?.owner === owner) return existing.ref;

		// Cache only attached refs. Abandoned renders must not register elements.
		const ref: RefCallback<HTMLElement> = element => {
			if (!element) return ;

			controller ??= connect();
			const release = register(controller,
									 element);
			const registration = {owner,
								  ref};
			registry.set(id,
						 registration);

			return () => {
				if (registry.get(id) !== registration) return ;

				registry.delete(id);
				if (!lists.size &&
					!items.size)
				{
					const scope = controller;
					controller = undefined;
					scope?.dispose();
				}
				else release();
			};
		};

		return ref;
	}


	return {
		listRef: (listId, orientation = "vertical") =>
			bind(lists,
				 listId,
				 orientation,
				 (scope, element) => scope.registerList(element,
														listId,
														orientation)),
		itemRef: (listId, itemId) =>
			bind(items,
				 itemId,
				 listId,
				 (scope, element) => scope.registerItem(element,
														listId,
														itemId))
	};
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
							 customPreview),
		[customPreview]
	);
}
