import {expect, test, vi} from "vitest";
import {planDrop, type DndModel, type DropIntent} from "../../packages/core/src/index";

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
])("moves $key to original slot $slot without changing the input", ({key, slot, expected}) => {
	const result = planDrop(snapshot, {...move, itemIds: [key], slot}, model);
	if (!result.ok) throw new Error(result.reason);

	expect(result.next).toHaveLength(2);
	expect(result.next[0]).toBe(other);
	const updated = result.next[1];
	expect(updated?.name).toBe("A");
	expect(updated?.cards.map((card) => card.key)).toEqual(expected);
	for (const card of cards) {
		expect(updated?.cards[expected.indexOf(card.key)]).toBe(card);
	}
	expect(lane.cards.map((card) => card.key)).toEqual([4, 5, 6]);
});

test.each([1, 2])("keeps the original snapshot for an unchanged move to slot %i", (slot) => {
	const withItems = vi.fn(model.withItems);
	const result = planDrop(snapshot, {...move, itemIds: [5], slot}, {...model, withItems});
	if (!result.ok) throw new Error(result.reason);
	expect(result.next).toBe(snapshot);
	expect(withItems).not.toHaveBeenCalled();
});

test.each([-1, 4, 1.5, NaN, Infinity])("rejects invalid slot %s", (slot) => {
	expect(planDrop(snapshot, {...move, slot}, model)).toEqual({ok: false, reason: "invalid-slot"});
});

test.each([
	{change: {sourceListId: "missing"}, reason: "stale-source"},
	{change: {itemIds: [99]}, reason: "stale-source"},
	{change: {itemIds: ["4"]}, reason: "stale-source"},
	{change: {itemIds: []}, reason: "invalid-selection"},
	{change: {itemIds: [4, 5]}, reason: "invalid-selection"},
	{change: {targetListId: "missing"}, reason: "missing-target"},
	{change: {targetListId: "B", slot: 0}, reason: "forbidden"},
	{change: {effect: "copy" as const}, reason: "forbidden"}
])("rejects $change without replacing a list", ({change, reason}) => {
	const withItems = vi.fn(model.withItems);
	expect(planDrop(snapshot, {...move, ...change}, {...model, withItems})).toEqual({
		ok: false,
		reason
	});
	expect(withItems).not.toHaveBeenCalled();
});

test("rejects a stale selection from an empty list", () => {
	const empty = {...lane, cards: []};
	expect(planDrop([empty], {...move, slot: 0}, model)).toEqual({
		ok: false,
		reason: "stale-source"
	});
});

test.each([0, 1])("keeps a single item in place at slot %i", (slot) => {
	const single = [{...lane, cards: [{key: 4}]}];
	const result = planDrop(single, {...move, slot}, model);
	if (!result.ok) throw new Error(result.reason);
	expect(result.next).toBe(single);
});

test("rejects ambiguous list and item IDs", () => {
	const duplicate = {...lane, cards: [...cards, {key: 4}]};
	for (const lists of [[lane, lane], [duplicate]]) {
		expect(planDrop(lists, move, model)).toEqual({ok: false, reason: "invalid-selection"});
	}
});
