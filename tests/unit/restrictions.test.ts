import {expect,
		test,
		vi} from "vitest";
import {planDrop,
		type DndModel,
		type DropIntent,
		type DropRules} from "../../packages/core/src/index";


type Card = {id: number; type?: string};
type Lane = {id: string; cards: readonly Card[]};
type Rules = DropRules<Lane, Card>;


const card = Object.freeze({id: 13,
							type: "Task"});
const source = Object.freeze({id: "A",
							  cards: Object.freeze([card])});
const target = Object.freeze({id: "B",
							  cards: Object.freeze([])});
const board = Object.freeze([source,
							 target]);
const move: DropIntent = {
	sourceListId: "A",
	itemIds: [13],
	targetListId: "B",
	slot: 0,
	effect: "move"
};
const copy: DropIntent = {...move,
						  effect: "copy"};
const model: DndModel<Lane, Card> = {
	getListId: (lane) => lane.id,
	getItemId: (item) => item.id,
	getItems: (lane) => lane.cards,
	withItems: (lane, cards) => ({...lane, cards}),
	cloneItem: (item) => ({...item, id: 14})
};


function
reject(rules: Rules,
	   intent: DropIntent = copy)
{
	const withItems = vi.fn(model.withItems);
	const cloneItem = vi.fn(model.cloneItem);
	const result = planDrop(board,
							intent,
							{...model,
							 rules,
							 withItems,
							 cloneItem});
	expect(result).toEqual({ok: false,
							reason: "forbidden"});
	expect(withItems).not.toHaveBeenCalled();
	expect(cloneItem).not.toHaveBeenCalled();
}


test(
	"rejects disabled sources and targets before cloning",
	() => {
		reject({source: (list, item) => ({disabled: list === source && item === card})});
		reject({target: (list) => ({disabled: list === target})});
	}
);
test(
	"enforces target rules even for a same-list no-op",
	() => {
		reject({target: () => ({disabled: true})},
			   {...move,
				targetListId: "A"});
	}
);
test(
	"requires an allowed type and rejects an empty allowlist",
	() => {
		reject({target: () => ({allowedTypes: ["task"]})});
		reject({getItemType: (item) => item.type,
				target: () => ({allowedTypes: ["note"]})});
		reject({getItemType: (item) => item.type,
				target: () => ({allowedTypes: []})});
	}
);
test(
	"matches item types without regard to case",
	() => {
		const rules: Rules = {
			getItemType: (item) => item.type,
			target: () => ({allowedTypes: ["NOTE", "TASK"]})
		};
		expect(planDrop(board,
						move,
						{...model, rules}).ok).toBe(true);
	}
);
test(
	"requires both sides to allow the requested effect without fallback",
	() => {
		reject({source: () => ({allowedEffects: ["move"]})});
		reject({target: () => ({allowedEffects: ["move"]})});
		reject({source: () => ({allowedEffects: []})},
			   move);
		reject({target: () => ({allowedEffects: []})});
	}
);
test(
	"allows copying but prevents moving a toolbox template",
	() => {
		const rules: Rules = {
			source: () => ({allowedEffects: ["copy"]}),
			target: () => ({allowedEffects: ["move", "copy"]})
		};
		reject(rules, move);
		const result = planDrop(board,
								copy,
								{...model, rules});
		if (!result.ok) throw new Error(result.reason);

		expect(result.next[0]).toBe(source);
		expect(result.next[1]?.cards[0]?.id).toBe(14);
	}
);
test(
	"validates once against the current snapshot and the original slot",
	() => {
		const validate = vi.fn(() => true);
		const rules = {validate};
		expect(planDrop(board,
						move,
						{...model, rules}).ok).toBe(true);
		expect(validate).toHaveBeenCalledExactlyOnceWith({snapshot: board,
														 source,
														 target,
														 item: card,
														 intent: move});
		validate.mockReturnValue(false);
		reject(rules, move);
	}
);
test(
	"rejects thrown validation errors without cloning",
	() => {
		reject({validate: () => {throw new Error("Unavailable");}});
	}
);
test(
	"checks the copied item's type before replacing any list",
	() => {
		const withItems = vi.fn(model.withItems);
		const rules: Rules = {
			getItemType: (item) => item.type,
			target: () => ({allowedTypes: ["task"]})
		};
		const result = planDrop(board,
								copy,
								{...model,
								 rules,
								 withItems,
								 cloneItem: () => ({id: 14, type: "note"})});
		expect(result).toEqual({ok: false,
								reason: "forbidden"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"applies restrictions to the resolved nested target",
	() => {
		const column = {id: "column",
						cards: []};
		const nested = [source,
						{id: "root",
						 cards: [{id: 2}]}];
		const withItems = vi.fn(model.withItems);
		const result = planDrop(nested,
								{...move,
								 targetListId: "column"},
								{...model,
								 withItems,
								 children: {
									getLists: (item) => item.id === 2 ? [column] : [],
									withLists: (item) => item
								 },
								 rules: {
									target: (list) => ({disabled: list === column})
								 }});
		expect(result).toEqual({ok: false,
								reason: "forbidden"});
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"skips custom validation when built-in restrictions reject the drop",
	() => {
		const validate = vi.fn(() => true);
		reject({source: () => ({disabled: true}),
				validate});
		expect(validate).not.toHaveBeenCalled();
	}
);
