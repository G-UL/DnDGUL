import type {DropIntent,
			 Id} from "@g-ul/dnd-core";
import type {ControllerOptions,
			 DragSession} from "./index.js";


/** Capture selection and source permissions without planning a drop or cloning. */
export function createSession<List, Item>(
	options: ControllerOptions<List, Item>,
	sourceListId: Id,
	itemId: Id,
	sessionId: Id
): DragSession | undefined
{
	const {model} = options;
	const itemIds = Array.from(options.getSelection?.(sourceListId,
													  itemId) ?? [itemId]);
	const pending = new Set(itemIds);
	if (!pending.has(itemId) ||
		pending.size !== itemIds.length) return ;

	const queue = Array.from(options.getSnapshot());
	const visited = new Set<Id>();
	for (const list of queue)
	{
		const id = model.getListId(list);
		if (visited.has(id)) return ;

		visited.add(id);
		if (id !== sourceListId)
		{
			if (model.children)
			{
				for (const item of model.getItems(list))
				{
					for (const child of model.children.getLists(item)) queue.push(child);
				}
			}

			continue;
		}

		let allowedEffects: DropIntent["effect"][] = ["move"];
		if (model.cloneItem) allowedEffects.push("copy");

		for (const item of model.getItems(list))
		{
			if (!pending.delete(model.getItemId(item))) continue;

			const rule = model.rules?.source?.(list,
											   item);
			if (rule?.disabled) return ;

			const effects = rule?.allowedEffects;
			if (effects) allowedEffects = allowedEffects.filter(effect => effects.includes(effect));
			if (!allowedEffects.length) return ;
		}

		if (pending.size) return ;

		return Object.freeze({sessionId,
							  sourceListId,
							  itemIds: Object.freeze(itemIds),
							  allowedEffects: Object.freeze(allowedEffects)});
	}
}
