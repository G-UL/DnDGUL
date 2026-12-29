import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,
		test,
		vi} from "vitest";
import {useDnd,
		type UseDndOptions} from "../../../packages/react/src/index";


type Lane = {name: string,
			 cards: readonly number[]};


function
Board(options: UseDndOptions<Lane, number>)
{
	const dnd = useDnd(options);

	return options.value.map(
		lane => createElement(
			"ul",
			{key: lane.name,
			 ref: dnd.listRef(lane.name)},
			lane.cards.map(
				id => createElement(
					"li",
					{key: id,
					 ref: dnd.itemRef(lane.name,
									  id)},
					`Item ${id}`
				)
			)
		)
	);
}


test(
	"server rendering preserves React children without starting a drag scope",
	() => {
		const onStart = vi.fn();
		const onCommit = vi.fn();
		const onEnd = vi.fn();
		const markup = renderToStaticMarkup(createElement(Board, {
			value: [{name: "A",
					 cards: [13]},
					{name: "B",
					 cards: []}],
			model: {
				getListId: lane => lane.name,
				getItemId: id => id,
				getItems: lane => lane.cards,
				withItems: (lane, cards) => ({...lane,
											  cards})
			},
			onStart,
			onCommit,
			onEnd
		}));
		expect(markup).toBe("<ul><li>Item 13</li></ul><ul></ul>");
		expect(onStart).not.toHaveBeenCalled();
		expect(onCommit).not.toHaveBeenCalled();
		expect(onEnd).not.toHaveBeenCalled();
	}
);
