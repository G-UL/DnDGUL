import type {RefCallback} from "react";
import {expect,
		test,
		vi} from "vitest";
import {createRefs} from "../../../packages/react/src/refs";


function
setup()
{
	const releaseList = vi.fn();
	const releaseItem = vi.fn();
	const registerList = vi.fn(() => releaseList);
	const registerItem = vi.fn(() => releaseItem);
	const dispose = vi.fn();
	const connect = vi.fn(() => ({registerList,
								  registerItem,
								  dispose}));

	return {refs: createRefs(connect),
			connect,
			registerList,
			registerItem,
			releaseList,
			releaseItem,
			dispose};
}


function
attach(ref: RefCallback<HTMLElement>, element: HTMLElement)
{
	const detach = ref(element);
	if (typeof detach !== "function") throw new Error("Missing ref cleanup");

	return detach;
}


test(
	"mounted list and item refs survive rerenders without registering twice",
	() => {
		const {refs, connect, registerList, registerItem} = setup();
		const list = refs.listRef("A");
		const item = refs.itemRef("A", 13);
		const parent = {} as HTMLElement;
		const child = {} as HTMLElement;
		expect(connect).not.toHaveBeenCalled();

		attach(list, parent);
		const detach = attach(item, child);
		expect(refs.listRef("A", "vertical")).toBe(list);
		expect(refs.itemRef("A", 13)).toBe(item);
		expect(refs.itemRef("A", "13")).not.toBe(item);
		expect(attach(item, child)).toBe(detach);
		expect(connect).toHaveBeenCalledTimes(1);
		expect(registerList).toHaveBeenCalledExactlyOnceWith(parent, "A", "vertical");
		expect(registerItem).toHaveBeenCalledExactlyOnceWith(child, "A", 13);
	}
);
test(
	"forwarded null releases an item and stale cleanup preserves its replacement",
	() => {
		const {refs, releaseItem, dispose} = setup();
		const detachList = attach(refs.listRef("A"), {} as HTMLElement);
		const item = refs.itemRef("A", 13);
		const previous = attach(item, {} as HTMLElement);
		item(null);
		item(null);
		expect(releaseItem).toHaveBeenCalledTimes(1);

		const current = attach(item, {} as HTMLElement);
		previous();
		expect(releaseItem).toHaveBeenCalledTimes(1);
		current();
		expect(releaseItem).toHaveBeenCalledTimes(2);
		expect(dispose).not.toHaveBeenCalled();
		detachList();
		expect(dispose).toHaveBeenCalledTimes(1);
	}
);
test(
	"changing orientation or parent replaces the affected ref",
	() => {
		const {refs, registerList, registerItem, releaseList, dispose} = setup();
		const list = refs.listRef("A");
		const item = refs.itemRef("A", 13);
		const parent = {} as HTMLElement;
		const child = {} as HTMLElement;
		const detachList = attach(list, parent);
		const detachItem = attach(item, child);
		const horizontal = refs.listRef("A", "horizontal");
		const moved = refs.itemRef("B", 13);
		expect(horizontal).not.toBe(list);
		expect(moved).not.toBe(item);

		detachList();
		expect(releaseList).toHaveBeenCalledTimes(1);
		attach(horizontal, parent);
		detachItem();
		attach(moved, child);
		list(null);
		item(null);
		expect(registerList).toHaveBeenLastCalledWith(parent, "A", "horizontal");
		expect(registerItem).toHaveBeenLastCalledWith(child, "B", 13);
		expect(refs.listRef("A", "horizontal")).toBe(horizontal);
		expect(refs.itemRef("B", 13)).toBe(moved);
		expect(dispose).not.toHaveBeenCalled();
	}
);
test(
	"the last detach disposes once and remount starts a fresh controller",
	() => {
		const {refs, connect, dispose} = setup();
		const list = refs.listRef("A");
		const parent = {} as HTMLElement;
		const first = attach(list, parent);
		first();
		first();
		expect(dispose).toHaveBeenCalledTimes(1);

		const second = attach(list, parent);
		expect(connect).toHaveBeenCalledTimes(2);
		first();
		expect(dispose).toHaveBeenCalledTimes(1);
		second();
		expect(dispose).toHaveBeenCalledTimes(2);
	}
);
