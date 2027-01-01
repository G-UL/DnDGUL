import type {Id} from "@g-ul/dnd-core";
import type {DndController} from "@g-ul/dnd-dom";
import type {RefCallback} from "react";
import type {DndBindings} from "./index.js";


type Registration = {owner: Id,
					 element: HTMLElement,
					 ref: RefCallback<HTMLElement>,
					 detach: () => void};


/** Reuse mounted refs by list orientation or item parent, scoped to this hook. */
export function createRefs(connect: () => DndController): DndBindings
{
	const lists = new Map<Id, Registration>();
	const items = new Map<Id, Registration>();
	let controller: DndController | undefined;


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
			const active = registry.get(id);
			if (!element)
			{
				// A composed ref may forward null instead of returning React's cleanup.
				if (active?.ref === ref) active.detach();

				return ;
			}

			if (active?.ref === ref &&
				active.element === element) return active.detach;

			controller ??= connect();
			const release = register(controller,
									 element);
			const detach = () => {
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
			const registration = {owner,
								  element,
								  ref,
								  detach};
			registry.set(id,
						 registration);

			return detach;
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
