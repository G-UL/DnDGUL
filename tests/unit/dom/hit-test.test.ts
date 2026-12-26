import {expect,
		test,
		vi} from "vitest";
import type {Binding} from "../../../packages/dom/src/controller";
import {hitTest} from "../../../packages/dom/src/hit-test";


function
element(...children: Element[])
{
	return {children} as unknown as Element;
}


function
layout(orientation: "vertical" | "horizontal")
{
	const first = element();
	const second = element();
	const list = element(first,
						 second);
	const bindings = new Map<Element, Binding>();
	bindings.set(list,
				 {kind: "list",
				  listId: "A",
				  orientation});
	// Deliberately register in reverse order to simulate adapter remounts.
	bindings.set(second,
				 {kind: "item",
				  listId: "A",
				  itemId: 14,
				  draggable: null});
	bindings.set(first,
				 {kind: "item",
				  listId: "A",
				  itemId: 13,
				  draggable: null});
	const measureFirst = vi.fn(() => ({top: 10,
									   height: 21,
									   left: 100,
									   width: 60}));
	const measureSecond = vi.fn(() => ({top: 41,
										height: 40,
										left: 170,
										width: 20}));
	Object.assign(first,
				  {getBoundingClientRect: measureFirst});
	Object.assign(second,
				  {getBoundingClientRect: measureSecond});

	return {list,
			bindings,
			first,
			second,
			measureFirst,
			measureSecond};
}


test.each([
	{clientY: -1, slot: 0},
	{clientY: 20.4, slot: 0},
	{clientY: 20.5, slot: 1},
	{clientY: 36, slot: 1},
	{clientY: 60, slot: 1},
	{clientY: 61, slot: 2},
	{clientY: 100, slot: 2}
])(
	"vertical pointer at $clientY selects slot $slot before source removal",
	({clientY, slot}) => {
		const {list, bindings} = layout("vertical");
		expect(hitTest(list,
					   bindings,
					   {clientX: 300,
						clientY})?.slot).toBe(slot);
	}
);
test.each([
	{clientX: 129, slot: 0},
	{clientX: 130, slot: 1},
	{clientX: 165, slot: 1},
	{clientX: 180, slot: 2}
])(
	"horizontal pointer at $clientX selects slot $slot independently of height",
	({clientX, slot}) => {
		const {list, bindings} = layout("horizontal");
		expect(hitTest(list,
					   bindings,
					   {clientX,
						clientY: 0})?.slot).toBe(slot);
	}
);
test(
	"ignore decorations, foreign items and nested lists while following wrappers",
	() => {
		const {bindings, first, second} = layout("vertical");
		const nested = element(second);
		const foreign = element();
		const list = element(element(),
							 element(first),
							 nested,
							 foreign);
		bindings.set(list,
					 {kind: "list",
					  listId: "A",
					  orientation: "vertical"});
		bindings.set(nested,
					 {kind: "list",
					  listId: "B",
					  orientation: "vertical"});
		bindings.set(foreign,
					 {kind: "item",
					  listId: "B",
					  itemId: 15,
					  draggable: null});
		expect(hitTest(list,
					   bindings,
					   {clientX: 0,
						clientY: 100})?.slot).toBe(1);
	}
);
test(
	"an empty registered list accepts slot zero while a released list has no slot",
	() => {
		const list = element();
		const bindings = new Map<Element, Binding>();
		const pointer = {clientX: 0,
						 clientY: 0};
		bindings.set(list,
					 {kind: "list",
					  listId: 0,
					  orientation: "vertical"});
		expect(hitTest(list,
					   bindings,
					   pointer)?.slot).toBe(0);
		bindings.delete(list);
		expect(hitTest(list,
					   bindings,
					   pointer)).toBeUndefined();
	}
);
test(
	"measure only as far as needed and read fresh positions after scrolling",
	() => {
		const {list, bindings, measureFirst, measureSecond} = layout("vertical");
		const pointer = {clientX: 0, clientY: 10};
		expect(hitTest(list,
					   bindings,
					   pointer)?.slot).toBe(0);
		expect(measureSecond).not.toHaveBeenCalled();
		measureFirst.mockReturnValue({top: -10,
									  height: 21,
									  left: 100,
									  width: 60});
		expect(hitTest(list,
					   bindings,
					   pointer)?.slot).toBe(1);
	}
);
test(
	"ignore invalid pointer coordinates and item targets",
	() => {
		const {list, bindings, first} = layout("vertical");
		expect(hitTest(list,
					   bindings,
					   {clientX: 0,
						clientY: NaN})).toBeUndefined();
		expect(hitTest(first,
					   bindings,
					   {clientX: 0,
						clientY: 10})).toBeUndefined();
	}
);
test.each([
	{clientY: 0, edge: 10},
	{clientY: 30, edge: 36},
	{clientY: 90, edge: 81}
])(
	"place the preview at edge $edge for pointer position $clientY",
	({clientY, edge}) => {
		const {list, bindings} = layout("vertical");
		expect(hitTest(list,
					   bindings,
					   {clientX: 0,
						clientY})?.edge).toBe(edge);
	}
);
