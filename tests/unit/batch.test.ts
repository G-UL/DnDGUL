import {expect,
		test,
		vi} from "vitest";
import {planDrop,
		type DndModel,
		type DropIntent} from "../../packages/core/src/index";


type Item = {id: number; columns?: readonly List[]};
type List = {id: string; items: readonly Item[]};


function
list(id: string,
	 ...items: Item[]): List
{
	return Object.freeze({id,
						  items: Object.freeze(items)});
}


const model: DndModel<List, Item> = {
	getListId: (lane) => lane.id,
	getItemId: (item) => item.id,
	getItems: (lane) => lane.items,
	withItems: (lane, items) => ({...lane, items})
};
const source = list("A", {id: 1}, {id: 2}, {id: 3}, {id: 4});
const target = list("B", {id: 5}, {id: 6});
const board = Object.freeze([source, target]);
const move: DropIntent = {
	sourceListId: "A",
	itemIds: [1, 3],
	targetListId: "B",
	slot: 1,
	effect: "move"
};
const copy: DropIntent = {...move,
						  effect: "copy"};


test(
	"moves nonadjacent items together in selection order",
	() => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop(board,
								{...move,
								 itemIds: [3, 1]},
								{...model, withItems});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]?.items.map((item) => item.id)).toEqual([2, 4]);
		const inserted = result.next[1]?.items;
		expect(inserted?.map((item) => item.id)).toEqual([5, 3, 1, 6]);
		expect(inserted?.[1]).toBe(source.items[2]);
		expect(inserted?.[2]).toBe(source.items[0]);
		expect(withItems).toHaveBeenCalledTimes(2);
	}
);
test.each([
	{slot: 0, expected: [1, 3, 2, 4]},
	{slot: 2, expected: [2, 1, 3, 4]},
	{slot: 4, expected: [2, 4, 1, 3]}
])(
	"adjusts slot $slot for only the selected items before it",
	({slot, expected}) => {
		const result = planDrop(board,
								{...move,
								 targetListId: "A",
								 slot},
								model);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]?.items.map((item) => item.id)).toEqual(expected);
		expect(result.next[1]).toBe(target);
	}
);
test(
	"returns the original snapshot for a contiguous unchanged batch",
	() => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop(board,
								{...move,
								 targetListId: "A",
								 itemIds: [1, 2]},
								{...model, withItems});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next).toBe(board);
		expect(withItems).not.toHaveBeenCalled();
	}
);
test.each([
	{itemIds: [1, 1], reason: "invalid-selection"},
	{itemIds: [1, 99], reason: "stale-source"},
	{itemIds: [1, 5], reason: "invalid-selection"}
])(
	"rejects an invalid batch $itemIds before changing either list",
	({itemIds, reason}) => {
		const withItems = vi.fn(model.withItems);
		expect(planDrop(board,
						{...move, itemIds},
						{...model, withItems})).toEqual({ok: false, reason});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"checks every member before cloning the first",
	() => {
		const withItems = vi.fn(model.withItems);
		const cloneItem = vi.fn((item: Item) => ({id: item.id + 10}));
		const result = planDrop(board,
								copy,
								{...model,
								 withItems,
								 cloneItem,
								 rules: {validate: ({item}) => item.id !== 3}});
		expect(result).toEqual({ok: false,
								reason: "forbidden"});
		expect(cloneItem).not.toHaveBeenCalled();
		expect(withItems).not.toHaveBeenCalled();
	}
);
test.each(["A", "B"])(
	"copies in order at the original slot in %s",
	(targetListId) => {
		const result = planDrop(board,
								{...copy, targetListId},
								{...model,
								 cloneItem: (item) => ({id: item.id + 10})});
		if (!result.ok) throw new Error(result.reason);

		const same = targetListId === "A";
		const inserted = result.next[same ? 0 : 1]?.items;
		expect(inserted?.map((item) => item.id)).toEqual(same ?
														 [1, 11, 13, 2, 3, 4] :
														 [5, 11, 13, 6]);
		expect(result.next[same ? 1 : 0]).toBe(same ? target : source);
	}
);


const nested: DndModel<List, Item> = {
	...model,
	children: {
		getLists: (item) => item.columns ?? [],
		withLists: (item, columns) => ({...item, columns})
	}
};
const containers = list("A",
						{id: 1, columns: [list("left", {id: 2})]},
						{id: 3, columns: [list("right")]});
test.each([
	{itemIds: [1, 2], reason: "invalid-selection"},
	{itemIds: [2, 1], reason: "invalid-selection"},
	{itemIds: [1, 3], reason: "cycle"}
])(
	"rejects ambiguous or cyclic nested batches $itemIds",
	({itemIds, reason}) => {
		const result = planDrop([containers],
								{...move,
								 itemIds,
								 targetListId: "right",
								 slot: 0},
								nested);
		expect(result).toEqual({ok: false, reason});
	}
);
test.each(["item", "list"])(
	"rejects reused %s IDs between two cloned subtrees",
	(kind) => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop([containers, target],
								copy,
								{...nested,
								 withItems,
								 cloneItem: (item) => ({
									 id: kind === "item" ? 10 : item.id + 10,
									 columns: [list(kind === "list" ? "same" : String(item.id),
													...(item.id === 1 ? [{id: 20}] : []))]
								 })});
		expect(result).toEqual({ok: false,
								reason: "invalid-copy"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"moves all containers into a nested column without copying their children",
	() => {
		const input = [containers,
					   list("B", {id: 4, columns: [list("empty")]})];
		const result = planDrop(input,
								{...move,
								 targetListId: "empty",
								 slot: 0},
								nested);
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]?.items).toEqual([]);
		const inserted = result.next[1]?.items[0]?.columns?.[0]?.items;
		expect(inserted).toHaveLength(2);
		expect(inserted?.[0]).toBe(containers.items[0]);
		expect(inserted?.[1]).toBe(containers.items[1]);
	}
);
test(
	"discards earlier clones when a later clone fails",
	() => {
		const withItems = vi.fn(model.withItems);
		const cloneItem = vi.fn((item: Item) => {
			if (item.id === 3) throw new Error("No ID available");

			return {id: 10};
		});
		const result = planDrop(board,
								copy,
								{...model,
								 withItems,
								 cloneItem});
		expect(result).toEqual({ok: false,
								reason: "invalid-copy"});
		expect(cloneItem).toHaveBeenCalledTimes(2);
		expect(withItems).not.toHaveBeenCalled();
	}
);
