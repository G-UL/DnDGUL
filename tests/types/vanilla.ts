import {attachDnd,
		type ListBinding,
		type VanillaDnd} from "../../packages/vanilla/src/index";


type Lane = {id: string,
			 cards: readonly number[]};


declare const lanes: readonly Lane[];
const list: ListBinding = {
	element: document.createElement("ul"),
	listId: "A",
	items: [{element: document.createElement("li"),
			 itemId: 13}]
};
const adapter: VanillaDnd = attachDnd({
	lists: [list],
	getSnapshot: () => lanes,
	model: {
		getListId: (lane: Lane) => lane.id,
		getItems: lane => lane.cards,
		getItemId: (card: number) => card,
		withItems: (lane, cards) => ({...lane,
									  cards})
	},
	onCommit: ({next}) => {
		const result: readonly Lane[] = next;
		// @ts-expect-error The adapter preserves Core's immutable snapshot.
		next.pop();
	}
});


adapter.update([{...list,
				 orientation: "horizontal"}]);
// @ts-expect-error Updating bindings requires elements, not model data.
adapter.update(lanes);
adapter.update([{...list,
				 // @ts-expect-error Item IDs are required even for a single item.
				 items: [{element: document.createElement("li")}]}]);
adapter.dispose();
