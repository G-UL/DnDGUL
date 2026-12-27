import {useState} from "react";
import type {DndBindings,
			 UseDndOptions} from "../../packages/react/src/index";


type Card = {readonly key: number,
			 readonly title: string};
type Lane = {readonly name: string,
			 readonly cards: readonly Card[]};


// Compile the proposed hook signature without exporting a runtime stub.
declare function useDnd<List, Item>(
	options: UseDndOptions<List, Item>
): DndBindings;


const model: UseDndOptions<Lane, Card>["model"] = {
	getListId: lane => lane.name,
	getItems: lane => lane.cards,
	getItemId: card => card.key,
	withItems: (lane, cards) => ({...lane,
								  cards})
};


export function Board()
{
	const [value, setValue] = useState<readonly Lane[]>([
		{name: "A",
		 cards: [{key: 13,
				  title: "Review typography"}]},
		{name: "B",
		 cards: []}
	]);
	const dnd = useDnd({
		value,
		model,
		onCommit: ({next}) => {
			setValue(next);
			// @ts-expect-error A commit exposes a read-only snapshot.
			next.pop();
		}
	});

	// @ts-expect-error Registration requires both the list ID and the item ID.
	dnd.itemRef("A");
	dnd.listRef("B",
				// @ts-expect-error A list has one supported axis.
				"grid");

	return value.map(
		lane => (
			<ul key={lane.name}
				ref={dnd.listRef(lane.name)}>
				{lane.cards.map(
					card => (
						<li key={card.key}
							ref={dnd.itemRef(lane.name,
											 card.key)}>
							{card.title}
						</li>
					)
				)}
			</ul>
		)
	);
}


// @ts-expect-error Controlled state requires a commit handler.
export const incomplete: UseDndOptions<Lane, Card> = {value: [],
													  model};
