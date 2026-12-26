import type {DndModel,
			 DropContext,
			 DropIntent,
			 DropRules,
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
	model: DndModel<List, Item>,
	collectItemIds: boolean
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
		if (!model.children && !collectItemIds) continue;

		for (const item of model.getItems(current.list))
		{
			const itemId = model.getItemId(item);
			if (itemIds.has(itemId)) return "invalid-selection";

			itemIds.add(itemId);
			for (const list of model.children?.getLists(item) ?? [])
			{
				queue.push({list,
							parent: {node: current, itemId}});
			}
		}
	}

	return {lists, itemIds};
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


/** Check the clone against the snapshot and its own siblings before rebuilding. */
function validCopy<List, Item>(
	original: Item,
	copy: Item,
	model: DndModel<List, Item>,
	itemIds: Set<Id>,
	listIds: Set<Id>
): boolean
{
	const pairs: [Item, Item][] = [[original, copy]];
	for (const [source, clone] of pairs)
	{
		const id = model.getItemId(clone);
		if (itemIds.has(id)) return false;

		itemIds.add(id);
		if (!model.children) continue;

		const columns = model.children.getLists(source);
		const copies = model.children.getLists(clone);
		if (columns.length !== copies.length) return false;

		for (const [index, column] of columns.entries())
		{
			const clonedColumn = copies[index];
			if (clonedColumn === undefined) return false;

			const listId = model.getListId(clonedColumn);
			if (listIds.has(listId)) return false;

			listIds.add(listId);
			const items = model.getItems(column);
			const clonedItems = model.getItems(clonedColumn);
			if (items.length !== clonedItems.length) return false;

			for (const [position, item] of items.entries())
			{
				const child = clonedItems[position];
				if (child === undefined) return false;

				pairs.push([item, child]);
			}
		}
	}

	return true;
}


function
acceptsType<List, Item>(
	rules: DropRules<List, Item>,
	item: Item,
	allowedTypes: readonly string[]
): boolean
{
	try
	{
		const type = rules.getItemType?.(item)?.toLowerCase();
		return type !== undefined &&
			   allowedTypes.some((allowed) => allowed.toLowerCase() === type);
	}
	catch
	{
		return false;
	}
}


/** Resolve permissions once per plan. Keep the target types for clone validation. */
function
checkRules<List, Item>(
	rules: DropRules<List, Item>,
	context: DropContext<List, Item>
)
{
	const {source, target, item, intent} = context;
	try
	{
		const from = rules.source?.(source, item);
		if (from?.disabled ||
			from?.allowedEffects?.includes(intent.effect) === false) return false;

		const to = rules.target?.(target);
		if (to?.disabled ||
			to?.allowedEffects?.includes(intent.effect) === false) return false;

		if (to?.allowedTypes &&
			!acceptsType(rules, item, to.allowedTypes)) return false;

		if (rules.validate && rules.validate(context) !== true) return false;

		return {allowedTypes: to?.allowedTypes};
	}
	catch
	{
		return false;
	}
}


/** Plan a single move or copy within or between lists in the current snapshot. */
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

	const index = locateLists(snapshot,
							  model,
							  effect === "copy");
	if (typeof index === "string") return {ok: false,
										   reason: index};

	const {lists} = index;
	const source = lists.get(sourceListId);
	const target = lists.get(targetListId);
	if (!source) return {ok: false,
								   reason: "stale-source"};
	if (!target) return {ok: false,
								   reason: "missing-target"};
	if (effect !== "move" && effect !== "copy") return {ok: false,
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

	const original = items[from];
	if (original === undefined) return {ok: false,
										reason: "stale-source"};

	const {rules} = model;
	if (effect === "copy" && !model.cloneItem) return {ok: false,
											  reason: "forbidden"};

	const permissions = rules && checkRules(rules,
											{snapshot,
											 source: source.list,
											 target: target.list,
											 item: original,
											 intent});
	if (permissions === false) return {ok: false,
									   reason: "forbidden"};

	if (effect === "copy" && model.cloneItem)
	{
		let clone: Item;
		try
		{
			clone = model.cloneItem(original);
		}
		catch
		{
			return {ok: false,
					reason: "invalid-copy"};
		}

		if (!validCopy(original,
					   clone,
					   model,
					   index.itemIds,
					   new Set(lists.keys())))
		{
			return {ok: false,
					reason: "invalid-copy"};
		}

		if (rules &&
			permissions?.allowedTypes &&
			!acceptsType(rules,
						 clone,
						 permissions.allowedTypes))
		{
			return {ok: false,
					reason: "forbidden"};
		}

		const destination = targetItems.slice();
		destination.splice(slot,
						   0,
						   clone);

		return {ok: true,
				next: rebuild(snapshot,
							  model,
							  lists,
							  new Map([[target, destination]]))};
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
