import {expect,
		test,
		vi} from "vitest";
import {planDrop,
		type DndModel,
		type Id} from "../../packages/core/src/index";


type Item = {id: Id; columns?: readonly List[]};
type List = {id: string; items: readonly Item[]};


const children = {
	getLists: (item: Item) => item.columns ?? [],
	withLists: (item: Item, columns: readonly List[]) => ({...item, columns})
};
const model: DndModel<List, Item> = {
	getListId: (list) => list.id,
	getItems: (list) => list.items,
	getItemId: (item) => item.id,
	withItems: (list, items) => ({...list, items}),
	children
};


function
list(id: string,
	 ...items: Item[]): List
{
	return Object.freeze({id,
						  items: Object.freeze(items)});
}


function
container(id: string,
		  ...columns: List[]): Item
{
	return Object.freeze({id,
						  columns: Object.freeze(columns)});
}


const selected = Object.freeze({id: 13});
const inner = container("inner", list("left", selected), list("right", {id: 14}));
const outer = container("outer", list("middle", inner), list("empty"));
const sibling = Object.freeze({id: 4});
const root = list("root", sibling, outer);
const destination = container("destination", list("target", {id: 1}, {id: 2}));
const board = Object.freeze([root, list("other", destination)]);


function
move(sourceListId: string,
	 id: Id,
	 targetListId: string,
	 slot = 0)
{
	return {sourceListId,
			itemIds: [id],
			targetListId,
			slot,
			effect: "move" as const};
}


function
apply(intent: ReturnType<typeof move>)
{
	const result = planDrop(board,
							intent,
							model);
	if (!result.ok) throw new Error(result.reason);

	return result.next;
}


test(
	"moves Item 13 between nested branches and preserves its identity",
	() => {
		const next = apply(move("left", 13,
								"target", 1));
		const updated = next[0]?.items[1]?.columns;
		const inserted = next[1]?.items[0]?.columns?.[0]?.items;
		expect(inserted?.map((item) => item.id)).toEqual([1,
														  13,
														  2]);
		expect(inserted?.[1]).toBe(selected);
		expect(updated?.[0]?.items[0]?.columns?.[0]?.items).toEqual([]);
		expect(updated?.[1]).toBe(outer.columns?.[1]);
		expect(inner.columns?.[0]?.items[0]).toBe(selected);
	}
);
test(
	"moves a whole subtree into an empty sibling column",
	() => {
		const next = apply(move("middle",
								"inner",
								"empty"));
		const columns = next[0]?.items[1]?.columns;
		expect(columns?.[0]?.items).toEqual([]);
		expect(columns?.[1]?.items[0]).toBe(inner);
		expect(next[1]).toBe(board[1]);
	}
);
test(
	"removing a root item before the target's ancestor keeps the correct path",
	() => {
		const next = apply(move("root",
								4,
								"right", 1));
		expect(next[0]?.items).toHaveLength(1);
		expect(next[0]?.items[0]?.columns?.[0]?.items[0]?.columns?.[1]?.items[1]).toBe(sibling);
	}
);
test(
	"inserting before the source's ancestor keeps the nested removal",
	() => {
		const next = apply(move("left",
								13,
								"root",
								0));
		expect(next[0]?.items[0]).toBe(selected);
		expect(next[0]?.items[2]?.columns?.[0]?.items[0]?.columns?.[0]?.items).toEqual([]);
	}
);
test(
	"reorders a nested list and preserves the snapshot on a no-op",
	() => {
		const next = apply(move("target",
								1,
								"target",
								2));
		expect(next[1]?.items[0]?.columns?.[0]?.items.map((item) => item.id)).toEqual([2,
																					   1]);
		expect(next[0]).toBe(root);
		expect(apply(move("target",
						  1,
						  "target",
						  1))).toBe(board);
	}
);
test.each([
	{intent: move("root",
				  "outer",
				  "middle"),
	 reason: "cycle"},
	{intent: move("root",
				  "outer",
				  "left"),
	 reason: "cycle"},
	{intent: move("middle",
				  "inner",
				  "right"),
	 reason: "cycle"},
	{intent: move("left",
				  13,
				  "empty",
				  1),
	 reason: "invalid-slot"},
	{intent: move("middle",
				  13,
				  "left"),
	 reason: "stale-source"},
	{intent: move("left",
				  13,
				  "gone"),
	 reason: "missing-target"}
])(
	"rejects $reason before rewriting any ancestor",
	({intent,
	  reason}) => {
		const withItems = vi.fn(model.withItems);
		const withLists = vi.fn(children.withLists);
		expect(planDrop(board,
						intent,
						{...model,
						 withItems,
						 children: {...children,
									withLists}})).toEqual({ok: false,
														   reason});
		expect(withItems).not.toHaveBeenCalled();
		expect(withLists).not.toHaveBeenCalled();
	}
);
test(
	"rejects duplicate list IDs across levels",
	() => {
		const input = [root,
					   list("left")];
		expect(planDrop(input,
						move("root",
							 4,
							 "left"),
						model)).toEqual({ok: false,
										 reason: "invalid-selection"});
	}
);
test(
	"rejects a malformed cyclic input without recursing indefinitely",
	() => {
		const items: Item[] = [];
		const loop = {id: "loop",
					  items};
		items.push(container("back",
							 loop));
		expect(planDrop([loop],
						move("loop",
							 "back",
							 "loop"),
						model)).toEqual({ok: false,
										 reason: "cycle"});
	}
);
test(
	"rebuilds a shared parent once when both columns change",
	() => {
		const withLists = vi.fn(children.withLists);
		const result = planDrop(board,
								move("left",
									 13,
									 "right",
									 1),
								{...model,
								 children: {...children,
											withLists}});
		if (!result.ok) throw new Error(result.reason);

		const updated = result.next[0]?.items[1]?.columns?.[0]?.items[0];
		expect(updated?.columns?.[0]?.items).toEqual([]);
		expect(updated?.columns?.[1]?.items[1]).toBe(selected);
		expect(withLists.mock.calls.map(([item]) => item.id)).toEqual(["inner",
																	   "outer"]);
	}
);
test(
	"rejects ambiguous item IDs across different depths",
	() => {
		const duplicate = list("duplicate",
							   {id: 13});
		expect(planDrop([root,
						 duplicate],
						move("left",
							 13,
							 "empty"),
						model)).toEqual({ok: false,
										 reason: "invalid-selection"});
	}
);
