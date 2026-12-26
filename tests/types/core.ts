import type {DndModel,
			 DropIntent,
			 PlanResult} from "../../packages/core/src/index";


// @ts-expect-error Browser globals must stay unavailable in core.
type BrowserDocument = typeof document;
type Card = {key: number};
type Lane = {name: string, cards: readonly Card[]};


const model: DndModel<Lane, Card> = {
	getListId: lane => lane.name,
	getItems: lane => lane.cards,
	getItemId: card => card.key,
	withItems: (lane, cards) => ({...lane, cards})
};


const move: DropIntent = {
	sourceListId: "A",
	itemIds: [13],
	targetListId: "B",
	slot: 1,
	effect: "move"
};


const trash: DropIntent = {...move,
						   // @ts-expect-error A drop cannot request deletion.
						   effect: "delete"};


// @ts-expect-error A planner cannot reorder the selection in place.
move.itemIds.reverse();


declare const result: PlanResult<Lane>;
if (result.ok)
{
	const snapshot: readonly Lane[] = result.next;
	// @ts-expect-error The next snapshot is read-only.
	result.next.pop();
}
else
{
	// @ts-expect-error Rejected transactions have no next state.
	const rejected = result.next;
}


const asynchronous: DndModel<Lane, Card> = {
	...model,
	rules: {
		// @ts-expect-error Drop validation must return a synchronous boolean.
		validate: async () => true
	}
};
