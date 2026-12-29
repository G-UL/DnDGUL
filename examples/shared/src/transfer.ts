import {planDrop,
		type DropIntent} from "@dndgul/core";
import {simpleModel,
		type Card,
		type Lane} from "./simple";


export const labels = {A: "Available",
					   B: "Selected"};


/** Keep list order regardless of the order in which cards were checked. */
export function checkedCards(
	list: Lane,
	checked: ReadonlySet<string>
)
{
	return list.items.filter(card => checked.has(card.id));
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
