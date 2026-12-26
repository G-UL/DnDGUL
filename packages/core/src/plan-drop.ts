import type {DndModel,
			 DropIntent,
			 PlanResult} from "./index.js";


/** Plan a single move within one root list, using the current snapshot. */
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
	for (const entry of snapshot.entries())
	{
		if (model.getListId(entry[1]) !== sourceListId) continue;
		if (source) return {ok: false,
							reason: "invalid-selection"};

		source = entry;
	}

	if (!source) return {ok: false,
						 reason: "stale-source"};

	if (targetListId !== sourceListId)
	{
		const exists = snapshot.some((list) => model.getListId(list) === targetListId);

		return {ok: false,
				reason: exists ?
						"forbidden" :
						"missing-target"};
	}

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

	if (!Number.isInteger(slot) ||
		slot < 0 ||
		items.length < slot)
	{
		return {ok: false,
				reason: "invalid-slot"};
	}

	// Removing an earlier item shifts the requested boundary one place left.
	const to = from < slot ?
			   slot - 1 :
			   slot;
	if (to === from) return {ok: true,
							 next: snapshot};

	const reordered = items.slice();
	const moved = reordered.splice(from,
								   1);
	reordered.splice(to,
					 0,
					 ...moved);
	const next = snapshot.slice();
	next[listIndex] = model.withItems(list,
									  reordered);

	return {ok: true,
			next};
}
