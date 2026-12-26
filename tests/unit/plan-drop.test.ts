import {expect,
		test,
		vi} from "vitest";
import {planDrop,
		type DndModel,
		type DropIntent} from "../../packages/core/src/index";


type Card = {readonly key: number};
type Lane = {readonly name: string; readonly cards: readonly Card[]};


const model: DndModel<Lane, Card> = {
	getListId: (lane) => lane.name,
	getItemId: (card) => card.key,
	getItems: (lane) => lane.cards,
	withItems: (lane, cards) => ({...lane, cards})
};
const cards = Object.freeze([4, 5, 6].map((key) => Object.freeze({key})));
const lane = Object.freeze({name: "A", cards});
const other = Object.freeze({name: "B", cards: Object.freeze([])});
const snapshot = Object.freeze([other, lane]);
const move: DropIntent = {
	sourceListId: "A",
	targetListId: "A",
	itemIds: [4],
	slot: 3,
	effect: "move"
};
test.each([
	{key: 4, slot: 3, expected: [5, 6, 4]},
	{key: 4, slot: 2, expected: [5, 4, 6]},
	{key: 6, slot: 0, expected: [6, 4, 5]},
	{key: 6, slot: 1, expected: [4, 6, 5]}
])(
	"moves $key to original slot $slot without changing the input",
	({key,
	  slot,
	  expected}) => {
		const result = planDrop(snapshot,
								{...move,
								 itemIds: [key],
								 slot},
								model);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next).toHaveLength(2);
		expect(result.next[0]).toBe(other);
		const updated = result.next[1];
		expect(updated?.name).toBe("A");
		expect(updated?.cards.map((card) => card.key)).toEqual(expected);
		for (const card of cards)
		{
			expect(updated?.cards[expected.indexOf(card.key)]).toBe(card);
		}

		expect(lane.cards.map((card) => card.key)).toEqual([4, 5, 6]);
	}
);
test.each([1, 2])(
	"keeps the original snapshot for an unchanged move to slot %i",
	(slot) => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop(snapshot,
								{...move,
								 itemIds: [5],
								 slot},
								{...model,
								 withItems});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next).toBe(snapshot);
		expect(withItems).not.toHaveBeenCalled();
	}
);
test.each([-1, 4, 1.5, NaN, Infinity])(
	"rejects invalid slot %s",
	(slot) => {
		expect(planDrop(snapshot,
						{...move,
						 slot},
						model)).toEqual({ok: false,
										 reason: "invalid-slot"});
	}
);
test.each([
	{change: {sourceListId: "missing"},
	 reason: "stale-source"},
	{change: {itemIds: [99]},
	 reason: "stale-source"},
	{change: {itemIds: ["4"]},
	 reason: "stale-source"},
	{change: {itemIds: []},
	 reason: "invalid-selection"},
	{change: {itemIds: [4,
						4]},
	 reason: "invalid-selection"},
	{change: {targetListId: "missing"},
	 reason: "missing-target"},
	{change: {effect: "copy" as const},
	 reason: "forbidden"}
])(
	"rejects $change without replacing a list",
	({change,
	  reason}) => {
		const withItems = vi.fn(model.withItems);
		expect(planDrop(snapshot,
						{...move,
						 ...change},
						{...model,
						 withItems})).toEqual({ok: false,
											   reason});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"rejects a stale selection from an empty list",
	() => {
		const empty = {...lane,
					   cards: []};
		expect(planDrop([empty],
						{...move,
						 slot: 0},
						model)).toEqual({ok: false,
										 reason: "stale-source"});
	}
);
test.each([0, 1])(
	"keeps a single item in place at slot %i",
	(slot) => {
		const single = [{...lane,
						 cards: [{key: 4}]}];
		const result = planDrop(single,
								{...move,
								 slot},
								model);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next).toBe(single);
	}
);
test(
	"rejects ambiguous list and item IDs",
	() => {
		const duplicate = {...lane,
						   cards: [...cards,
								   {key: 4}]};
		for (const lists of [[lane, lane], [duplicate]])
		{
			expect(planDrop(lists,
							move,
							model)).toEqual({ok: false,
											 reason: "invalid-selection"});
		}
	}
);


const target = Object.freeze({name: "B",
							  cards: Object.freeze([{key: 1},
													{key: 2}])});
const untouched = Object.freeze({name: "C",
								 cards: Object.freeze([{key: 7}])});
const transfer: DropIntent = {...move,
							  targetListId: "B",
							  slot: 1};
test.each([
	{slot: 0,
	 expected: [4, 1, 2]},
	{slot: 1,
	 expected: [1, 4, 2]},
	{slot: 2,
	 expected: [1, 2, 4]}
])(
	"returns both updated lists together at target slot $slot",
	({slot,
	  expected}) => {
		const input = Object.freeze([lane, untouched, target]);
		const result = planDrop(input,
								{...transfer,
								 slot},
								model);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next.map((list) => list.name)).toEqual(["A", "C", "B"]);
		expect(result.next[0]?.cards).toEqual(cards.slice(1));
		expect(result.next[1]).toBe(untouched);
		expect(result.next[2]?.cards.map((card) => card.key)).toEqual(expected);
		expect(result.next[2]?.cards[slot]).toBe(cards[0]);
		expect(input.flatMap((list) => list.cards.map((card) => card.key)))
			.toEqual([4, 5, 6, 7, 1, 2]);
	}
);
test(
	"moves the only item into an earlier empty list and rejects replay",
	() => {
		const selected = Object.freeze({key: 13});
		const source = Object.freeze({name: "A",
									  cards: Object.freeze([selected])});
		const intent = {...transfer,
						itemIds: [13],
						slot: 0};
		const result = planDrop([other, source],
								intent,
								model);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]?.cards).toHaveLength(1);
		expect(result.next[0]?.cards[0]).toBe(selected);
		expect(result.next[1]?.cards).toEqual([]);
		expect(planDrop(result.next,
						intent,
						model)).toEqual({ok: false,
										 reason: "stale-source"});
	}
);
test.each([
	{lists: [lane, target, target],
	 intent: transfer,
	 reason: "invalid-selection"},
	{lists: [lane,
			 {...target,
			  cards: [{key: 4}]}],
	 intent: transfer,
	 reason: "invalid-selection"},
	{lists: [lane, target],
	 intent: {...transfer,
			  slot: 3},
	 reason: "invalid-slot"},
	{lists: [lane, other],
	 intent: transfer,
	 reason: "invalid-slot"},
	{lists: [lane, target],
	 intent: {...transfer,
			  itemIds: [13]},
	 reason: "stale-source"},
	{lists: [lane, target],
	 intent: {...transfer,
			  effect: "copy" as const},
	 reason: "forbidden"}
])(
	"rejects a cross-list $reason before replacing either list",
	({lists,
	  intent,
	  reason}) => {
		const withItems = vi.fn(model.withItems);
		expect(planDrop(lists,
						intent,
						{...model,
						 withItems})).toEqual({ok: false,
											   reason});
		expect(withItems).not.toHaveBeenCalled();
	}
);
