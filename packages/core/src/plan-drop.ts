import type {DndModel,
			 DropIntent,
			 PlanResult} from "./index.js";


/** Plan a single move within or between root lists, using the current snapshot. */
export function planDrop<List, Item>(
	snapshot: readonly List[],
	intent: DropIntent,
	model: DndModel<List, Item>
): PlanResult<List>
{
	const {sourceListId, targetListId, itemIds, slot, effect} = intent;
	const [itemId] = itemIds;
	if (itemIds.length !== 1 ||
		itemId === undefined)
	{
		return {ok: false,
				reason: "invalid-selection"};
	}

	let source: [number, List] | undefined;
	let target: [number, List] | undefined;
	for (const entry of snapshot.entries())
	{
		const id = model.getListId(entry[1]);
		if (id === sourceListId)
		{
			if (source) return {ok: false,
								reason: "invalid-selection"};
			source = entry;
		}

		if (id === targetListId)
		{
			if (target) return {ok: false,
								reason: "invalid-selection"};

			target = entry;
		}
	}

	if (!source) return {ok: false,
						 reason: "stale-source"};

	if (!target) return {ok: false,
						 reason: "missing-target"};

	if (effect !== "move") return {ok: false,
								   reason: "forbidden"};

	const [listIndex, list] = source;
	const items = model.getItems(list);
	let from = -1;
	for (const [index, item] of items.entries())
	{
		if (model.getItemId(item) !== itemId) continue;
		if (from !== -1) return {ok: false,
								 reason: "invalid-selection"};

		from = index;
	}

	if (from === -1) return {ok: false,
							 reason: "stale-source"};

	const [targetIndex, targetList] = target;
	const sameList = listIndex === targetIndex;
	const targetItems = sameList ?
						items :
						model.getItems(targetList);
	if (!Number.isInteger(slot) ||
		slot < 0 ||
		targetItems.length < slot)
	{
		return {ok: false,
				reason: "invalid-slot"};
	}

	if (!sameList &&
		targetItems.some((item) => model.getItemId(item) === itemId))
	{
		return {ok: false,
				reason: "invalid-selection"};
	}

	// Only a removal from the target itself can shift the insertion slot.
	const to = sameList &&
			   from < slot ?
			   slot - 1 :
			   slot;
	if (sameList && to === from) return {ok: true,
										 next: snapshot};

	const remaining = items.slice();
	const moved = remaining.splice(from,
								   1);
	const destination = sameList ?
						remaining :
						targetItems.slice();
	destination.splice(to,
					   0,
					   ...moved);

	const next = snapshot.slice();
	next[listIndex] = model.withItems(list,
									  remaining);
	if (!sameList)
	{
		next[targetIndex] = model.withItems(targetList,
											destination);
	}

	return {ok: true,
			next};
}
