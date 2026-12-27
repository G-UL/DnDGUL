import type {DndModel,
			 DropContext,
			 DropIntent,
			 DropRules,
			 Id,
			 PlanResult,
			 RejectionReason} from "./index.js";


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


/** Check all originals before invoking the clone policy or rebuilding any list. */
function
checkRules<List, Item>(
	rules: DropRules<List, Item>,
	context: Omit<DropContext<List, Item>, "item">,
	selection: readonly Item[]
)
{
	const {source, target, intent} = context;
	try
	{
		const to = rules.target?.(target);
		if (to?.disabled ||
			to?.allowedEffects?.includes(intent.effect) === false) return false;

		for (const item of selection)
		{
			const from = rules.source?.(source, item);
			if (from?.disabled ||
				from?.allowedEffects?.includes(intent.effect) === false) return false;

			if (to?.allowedTypes &&
				!acceptsType(rules,
							 item,
							 to.allowedTypes)) return false;
		}

		if (rules.validate)
		{
			for (const item of selection)
			{
				if (rules.validate({...context,
									item}) !== true) return false;
			}
		}

		return {allowedTypes: to?.allowedTypes};
	}
	catch
	{
		return false;
	}
}


/** Reserve IDs across the entire batch, including every descendant. */
function
copySelection<List, Item>(
	selection: readonly Item[],
	model: DndModel<List, Item>,
	itemIds: Set<Id>,
	listIds: Set<Id>,
	allowedTypes: readonly string[] | undefined
): Item[] | "forbidden" | "invalid-copy"
{
	if (!model.cloneItem) return "forbidden";

	const copies: Item[] = [];
	for (const original of selection)
	{
		let clone: Item;
		try
		{
			clone = model.cloneItem(original);
		}
		catch
		{
			return "invalid-copy";
		}

		if (!validCopy(original,
					   clone,
					   model,
					   itemIds,
					   listIds)) return "invalid-copy";

		if (model.rules &&
			allowedTypes &&
			!acceptsType(model.rules,
						 clone,
						 allowedTypes)) return "forbidden";

		copies.push(clone);
	}

	return copies;
}


/** Check eligibility without cloning items or rebuilding lists. */
export function prepareDrop<List, Item>(
	snapshot: readonly List[],
	intent: DropIntent,
	model: DndModel<List, Item>
): | {readonly ok: true; readonly plan: () => PlanResult<List>}
   | {readonly ok: false; readonly reason: RejectionReason}
{
	const {sourceListId, targetListId, itemIds, slot, effect} = intent;
	const selected = new Set(itemIds);
	if (!selected.size ||
		selected.size !== itemIds.length)
	{
		return {ok: false,
				reason: "invalid-selection"};
	}

	const index = locateLists(snapshot,
							  model,
							  effect === "copy" ||
							  1 < selected.size);
	if (typeof index === "string") return {ok: false,
										   reason: index};

	const {lists} = index;
	const source = lists.get(sourceListId);
	const target = lists.get(targetListId);
	if (!source) return {ok: false,
						 reason: "stale-source"};

	if (!target) return {ok: false,
						 reason: "missing-target"};

	if (effect !== "move" &&
		effect !== "copy") return {ok: false,
								   reason: "forbidden"};

	const items = model.getItems(source.list);
	const byId = new Map<Id, Item>();
	const remaining: Item[] = [];
	let beforeSlot = 0;
	for (const [position, item] of items.entries())
	{
		const id = model.getItemId(item);
		if (!selected.has(id))
		{
			remaining.push(item);
			continue;
		}

		if (byId.has(id)) return {ok: false,
								  reason: "invalid-selection"};

		byId.set(id, item);
		if (position < slot) beforeSlot++;
	}

	const selection: Item[] = [];
	for (const id of itemIds)
	{
		const item = byId.get(id);
		if (item === undefined)
		{
			// Mixed parents (including ancestor + descendant) cannot share a source.
			const mixed = 1 < selected.size &&
						  index.itemIds.has(id);
			return {ok: false,
					reason: mixed ?
							"invalid-selection" :
							"stale-source"};
		}

		selection.push(item);
	}

	for (let parent = target.parent; parent; parent = parent.node.parent)
	{
		if (selected.has(parent.itemId)) return {ok: false,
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
		targetItems.some((item) => selected.has(model.getItemId(item))))
	{
		return {ok: false,
				reason: "invalid-selection"};
	}

	if (effect === "copy" &&
		!model.cloneItem) return {ok: false,
								  reason: "forbidden"};

	const permissions = model.rules && checkRules(model.rules,
												  {snapshot,
												   source: source.list,
												   target: target.list,
												   intent},
												  selection);
	if (permissions === false) return {ok: false,
									   reason: "forbidden"};

	const plan = (): PlanResult<List> => {
		const inserted = effect === "copy" ?
						 copySelection(selection,
									   model,
									   new Set(index.itemIds),
									   new Set(lists.keys()),
									   permissions?.allowedTypes) :
						 selection;
		if (typeof inserted === "string") return {ok: false,
												  reason: inserted};

		// Only selected items removed before the original boundary shift the slot.
		const reorder = sameList &&
						effect === "move";
		const base = reorder ?
					 remaining :
					 targetItems;
		const to = reorder ?
				   slot - beforeSlot :
				   slot;
		const destination = base.slice(0,
									   to).concat(inserted,
												  base.slice(to));
		if (reorder &&
			destination.every((item, i) => Object.is(item,
													 items[i])))
		{
			return {ok: true,
					next: snapshot};
		}

		const changes = new Map([[target,
								  destination]]);
		if (!sameList &&
			effect === "move") changes.set(source,
										   remaining);

		return {ok: true,
				next: rebuild(snapshot,
							  model,
							  lists,
							  changes)};
	};

	return {ok: true,
			plan};
}


/** Plan one atomic move or copy from a single source list. */
export function planDrop<List, Item>(
	snapshot: readonly List[],
	intent: DropIntent,
	model: DndModel<List, Item>
): PlanResult<List>
{
	const prepared = prepareDrop(snapshot,
								 intent,
								 model);

	return prepared.ok ?
		   prepared.plan() :
		   prepared;
}
