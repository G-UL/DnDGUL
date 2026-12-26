import {expect,
		test,
		vi} from "vitest";
import {planDrop,
		type DndModel,
		type DropIntent} from "../../packages/core/src/index";


type Card = {id: string; label: string; columns?: readonly Lane[]};
type Lane = {id: string; cards: readonly Card[]};


const model: DndModel<Lane, Card> = {
	getListId: (lane) => lane.id,
	getItems: (lane) => lane.cards,
	getItemId: (card) => card.id,
	withItems: (lane, cards) => ({...lane, cards})
};
const template = Object.freeze({id: "template",
								label: "New card"});
const toolbox = Object.freeze({id: "tools",
							   cards: Object.freeze([template])});
const target = Object.freeze({id: "target",
							  cards: Object.freeze([{id: "one",
													 label: "One"}])});
const board = Object.freeze([toolbox,
							 target]);
const copy: DropIntent = {
	sourceListId: "tools",
	itemIds: ["template"],
	targetListId: "target",
	effect: "copy",
	slot: 1
};
test(
	"reuses a toolbox template without removing or editing it",
	() => {
		const cloneItem = vi.fn((card: Card) => ({...card,
												  id: "two",
												  label: "Two"}));
		const first = planDrop(board,
							   copy,
							   {...model,
								cloneItem});
		if (!first.ok) throw new Error(first.reason);

		expect(first.next[0]).toBe(toolbox);
		expect(first.next[1]?.cards[1]).toEqual({id: "two",
												 label: "Two"});
		expect(first.next[1]?.cards[1]).not.toBe(template);
		expect(cloneItem).toHaveBeenCalledExactlyOnceWith(template);
		expect(target.cards).toHaveLength(1);
		const second = planDrop(first.next,
								copy,
								{...model,
								 cloneItem: (card) => ({...card,
														id: "three"})});
		if (!second.ok) throw new Error(second.reason);

		expect(second.next[0]).toBe(toolbox);
		expect(second.next[1]?.cards.map((card) => card.id)).toEqual(["one",
																	  "three",
																	  "two"]);
	}
);
test.each([0,
		   1])(
	"inserts a same-list copy at the unadjusted slot %i",
	(slot) => {
		const clone = {...template,
					   id: "new"};
		const result = planDrop(board,
								{...copy,
								 targetListId: "tools",
								 slot},
								{...model,
								 cloneItem: () => clone});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]?.cards[slot]).toBe(clone);
		expect(result.next[0]?.cards[1 - slot]).toBe(template);
		expect(result.next[1]).toBe(target);
	}
);
test.each(["template",
		   "one",
		   "elsewhere"])(
	"rejects a reused ID %s in a flat model",
	(id) => {
		const extra = {id: "extra",
					   cards: [{...template,
								id: "elsewhere"}]};
		const withItems = vi.fn(model.withItems);
		const result = planDrop([...board,
								 extra],
								copy,
								{...model,
								 withItems,
								 cloneItem: (card) => ({...card,
														id})});
		expect(result).toEqual({ok: false,
								reason: "invalid-copy"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
const children = {
	getLists: (card: Card) => card.columns ?? [],
	withLists: (card: Card, columns: readonly Lane[]) => ({...card,
														   columns})
};


function
group(id: string,
	  left: string,
	  right: string,
	  leaf: string): Card
{
	return {id,
			label: "Group",
			columns: [{id: left,
					   cards: [{...template,
								id: leaf}]},
					  {id: right,
					   cards: []}]};
}


const original = group("template",
					   "left",
					   "right",
					   "leaf");
const nested = [{...toolbox,
				 cards: [original]},
				{...target,
				 cards: [group("other",
							   "a",
							   "b",
							   "c")]}];
const nestedCopy = {...copy,
					targetListId: "b",
					slot: 0};
test(
	"copies a complete container into a nested empty column",
	() => {
		const clone = group("new",
							"new-left",
							"new-right",
							"new-leaf");
		const result = planDrop(nested,
								nestedCopy,
								{...model,
								 children,
								 cloneItem: () => clone});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]).toBe(nested[0]);
		expect(result.next[1]?.cards[0]?.columns?.[1]?.cards[0]).toBe(clone);
		expect(nested[1]?.cards[0]?.columns?.[1]?.cards).toEqual([]);
	}
);
test.each([
	original,
	group("new", "left", "y", "z"),
	group("new", "x", "x", "z"),
	group("new", "x", "y", "new"),
	group("new", "x", "y", "c"),
	{...template, id: "new"}
])(
	"rejects incomplete or conflicting subtrees before replacement",
	(clone) => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop(nested,
								nestedCopy,
								{...model,
								 children,
								 withItems,
								 cloneItem: () => clone});
		expect(result).toEqual({ok: false,
								reason: "invalid-copy"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"validates the target before requesting a clone",
	() => {
		const cloneItem = vi.fn((card: Card) => card);
		const config = {...model,
						children,
						cloneItem};
		expect(planDrop(nested,
						{...nestedCopy,
						 targetListId: "left"},
						config)).toEqual({ok: false,
										   reason: "cycle"});
		expect(planDrop(nested,
						{...nestedCopy,
						 slot: 2},
						config)).toEqual({ok: false,
										  reason: "invalid-slot"});
		expect(cloneItem).not.toHaveBeenCalled();
	}
);
test(
	"rejects a failed clone without constructing a replacement list",
	() => {
		const withItems = vi.fn(model.withItems);
		const result = planDrop(board,
								copy,
								{...model,
								 withItems,
								 cloneItem: () => {throw new Error("No ID available");}});
		expect(result).toEqual({ok: false,
								reason: "invalid-copy"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"a move never calls the copy policy",
	() => {
		const cloneItem = vi.fn((card: Card) => card);
		const result = planDrop(board,
								{...copy,
								 effect: "move"},
								{...model,
								 cloneItem});
		if (!result.ok) throw new Error(result.reason);

		expect(cloneItem).not.toHaveBeenCalled();
		expect(result.next[1]?.cards[1]).toBe(template);
	}
);
