import {planDrop,
		type DropIntent,
		type Id} from "@g-ul/dnd-core";
import {simpleModel,
		type Card,
		type Lane} from "./simple";


export const labels = {A: "Available",
					   B: "Selected"};


export const emptySearch = {A: "",
							B: ""};


export function matches(card: Card,
						query: string)
{
	const text = query.trim().toLowerCase();

	return card.id.toLowerCase().includes(text) ||
		   card.title.toLowerCase().includes(text);
}


export function filterLists(
	lists: readonly Lane[],
	search: typeof emptySearch
)
{
	if (!search.A.trim() &&
		!search.B.trim()) return lists;

	return lists.map(
		list => search[list.id].trim() ?
				simpleModel.withItems(list,
									  list.items.filter(card => matches(card,
																		search[list.id]))) :
				list
	);
}


/** Hit testing counts visible rows. Anchor the drop in the complete list. */
export function resolveTransferDrop(
	lists: readonly Lane[],
	visible: readonly Lane[],
	{intent, next}: {intent: DropIntent, next: readonly Lane[]}
)
{
	if (visible === lists) return {intent, next};

	if (next === visible) return {intent,
								  next: lists};

	const target = lists.find(list => list.id === intent.targetListId)!;
	const rows = visible.find(list => list.id === target.id)!.items;
	const before = rows[intent.slot];
	const last = rows.at(-1);
	let slot = target.items.length;
	if (before) slot = target.items.indexOf(before);
	else if (last) slot = target.items.indexOf(last) + 1;

	const drop = {...intent, slot};
	const result = planDrop(lists,
							drop,
							simpleModel);
	if (!result.ok) return ;

	return {intent: drop,
			next: result.next};
}


export function transferMessage(
	intent: DropIntent,
	target: Lane,
	query: string
)
{
	const count = intent.itemIds.length;
	const subject = count === 1 ?
					intent.itemIds[0] :
					`${count} cards`;
	const moved = new Set(intent.itemIds);
	const hidden = query.trim() &&
				   target.items.some(card => moved.has(card.id) &&
											 !matches(card, query));
	const message = `Moved ${subject} to ${labels[target.id]}.`;

	return hidden ?
		   `${message} Some moved cards were hidden by the destination search.` :
		   message;
}


/** Keep list order regardless of the order in which cards were checked. */
export function checkedCards(
	list: Lane,
	checked: ReadonlySet<string>
)
{
	return list.items.filter(card => checked.has(card.id));
}


/** Only a checked card starts a group drag, scoped to its visible list. */
export function dragSelection(
	visible: readonly Lane[],
	checked: ReadonlySet<string>,
	listId: Id,
	itemId: Id
): readonly Id[]
{
	if (!checked.has(String(itemId))) return [itemId];

	const source = visible.find(list => list.id === listId);
	if (!source) return [];

	return checkedCards(source,
						checked).map(card => card.id);
}


export function dragMessage(itemIds: readonly Id[])
{
	const subject = itemIds.length === 1 ?
					itemIds[0] :
					`${itemIds.length} cards`;

	return `Dragging ${subject}. Press Escape to cancel.`;
}


/** Append a batch in display order, even when the destination is filtered. */
export function planTransfer(
	lists: readonly Lane[],
	source: Lane["id"],
	target: Lane["id"],
	cards: readonly Card[]
)
{
	const destination = lists.find(list => list.id === target);
	if (!destination ||
		!cards.length) return ;

	const intent: DropIntent = {sourceListId: source,
								itemIds: cards.map(card => card.id),
								targetListId: target,
								slot: destination.items.length,
								effect: "move"};
	const result = planDrop(lists,
							intent,
							simpleModel);
	if (!result.ok) return ;

	return {intent,
			next: result.next};
}
