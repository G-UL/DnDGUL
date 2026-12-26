import type {DndModel,
			 DropIntent,
			 Id,
			 PlanResult} from "./index.js";


interface LocatedList<List>
{
	readonly list: List;
	readonly parent?: {node: LocatedList<List>; itemId: Id};
}


/** Walk the original tree before any insertion or removal can shift a path. */
function locateLists<List, Item>(
	snapshot: readonly List[],
	model: DndModel<List, Item>
)
{
	const queue: LocatedList<List>[] = snapshot.map((list) => ({list}));
	const lists = new Map<Id, LocatedList<List>>();
	const itemIds = new Set<Id>();

	for (const current of queue)
	{
		const id = model.getListId(current.list);
		if (lists.has(id))
		{
			for (let parent = current.parent; parent; parent = parent.node.parent)
			{
				if (parent.node.list === current.list) return "cycle";
			}

			return "invalid-selection";
		}

		lists.set(id, current);
		if (!model.children) continue;

		for (const item of model.getItems(current.list))
		{
			const itemId = model.getItemId(item);
			if (itemIds.has(itemId)) return "invalid-selection";

			itemIds.add(itemId);
			for (const list of model.children.getLists(item))
			{
				queue.push({list,
							parent: {node: current, itemId}});
			}
		}
	}

	return lists;
}


/** Rebuild both paths together, including any shared ancestors exactly once. */
function rebuild<List, Item>(
	snapshot: readonly List[],
	model: DndModel<List, Item>,
	lists: Map<Id, LocatedList<List>>,
	changes: Map<LocatedList<List>, Item[]>
): readonly List[]
{
	const replacements = new Map<Id, List>();
	const changedContainers = new Set<Id>();
	const replace = (list: List) => replacements.get(model.getListId(list)) ?? list;
	const {children} = model;

	// The index visits parents first, so every child is ready before its parent here.
	for (const [id, node] of Array.from(lists).reverse())
	{
		const items = changes.get(node);
		if (!items) continue;

		if (children)
		{
			for (const [index, item] of items.entries())
			{
				if (!changedContainers.has(model.getItemId(item))) continue;

				const columns = children.getLists(item).map(replace);
				items[index] = children.withLists(item, columns);
			}
		}

		replacements.set(id, model.withItems(node.list, items));
		if (node.parent)
		{
			const parent = node.parent.node;
			changedContainers.add(node.parent.itemId);
			if (!changes.has(parent))
			{
				changes.set(parent, model.getItems(parent.list).slice());
			}
		}
	}

	return snapshot.map(replace);
}


/** Plan a single move within or between lists in the current snapshot. */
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

	const lists = locateLists(snapshot, model);
	if (typeof lists === "string") return {ok: false,
													 reason: lists};

	const source = lists.get(sourceListId);
	const target = lists.get(targetListId);
	if (!source) return {ok: false,
								   reason: "stale-source"};
	if (!target) return {ok: false,
								   reason: "missing-target"};
	if (effect !== "move") return {ok: false,
											 reason: "forbidden"};

	const items = model.getItems(source.list);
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

	for (let parent = target.parent; parent; parent = parent.node.parent)
	{
		if (parent.itemId === itemId) return {ok: false,
														reason: "cycle"};
	}

	const sameList = source === target;
	const targetItems = sameList ?
						items :
						model.getItems(target.list);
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

	const changes = new Map([[source, remaining],
							 [target, destination]]);
	return {ok: true,
			next: rebuild(snapshot,
						  model,
						  lists,
						  changes)};
}
