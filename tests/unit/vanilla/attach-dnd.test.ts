import {getEventListeners} from "node:events";
import {expect,
		test,
		vi} from "vitest";
import {attachDnd,
		type ListBinding,
		type VanillaOptions} from "../../../packages/vanilla/src/index";


type Lane = {id: string,
			 items: readonly number[]};


function
element()
{
	const attributes = new Map<string, string>();

	return Object.assign(
		new EventTarget(),
		{ownerDocument: new EventTarget(),
		 children: [],
		 getAttribute: (name: string) => attributes.get(name) ?? null,
		 setAttribute: (name: string, value: string) => attributes.set(name,
																	   value),
		 removeAttribute: (name: string) => attributes.delete(name)}
	) as unknown as HTMLElement;
}


function
setup(overrides: Partial<VanillaOptions<Lane, number>> = {})
{
	const item = element();
	const source: ListBinding = {element: element(),
								 listId: "A",
								 items: [{element: item,
										  itemId: 13}]};
	const target: ListBinding = {element: element(),
								 listId: "B",
								 items: []};
	const options: VanillaOptions<Lane, number> = {
		lists: [source,
				target],
		model: {
			getListId: lane => lane.id,
			getItems: lane => lane.items,
			getItemId: item => item,
			withItems: (lane, items) => ({...lane,
										  items})
		},
		getSnapshot: () => [{id: "A",
							 items: [13]},
							{id: "B",
							 items: []}],
		onCommit: vi.fn(),
		onStart: vi.fn(),
		onEnd: vi.fn(),
		...overrides
	};

	return {adapter: attachDnd(options),
			options,
			source,
			target,
			item};
}


function
drag(element: HTMLElement,
	 type = "dragstart")
{
	element.dispatchEvent(Object.assign(
		new Event(type, {cancelable: true}),
		{clientY: 10,
		 dataTransfer: {setData: vi.fn(),
						getData: () => "internal"}}
	));
}


test(
	"keep an active drag across an unchanged render and commit to an empty list",
	() => {
		const {adapter, options, source, target, item} = setup();
		drag(item);
		adapter.update([{...source,
						 orientation: "vertical"},
						target]);
		expect(options.onEnd).not.toHaveBeenCalled();
		drag(target.element,
			 "drop");
		expect(options.onCommit).toHaveBeenCalledExactlyOnceWith({
			intent: expect.objectContaining({itemIds: [13],
											 targetListId: "B"}),
			next: [{id: "A",
					items: []},
				   {id: "B",
					items: [13]}]
		});
		adapter.dispose();
	}
);
test(
	"reuse a moved element under its new source list ID",
	() => {
		const {adapter, options, source, target, item} = setup({
			getSnapshot: () => [{id: "A",
								 items: []},
								{id: "B",
								 items: [13]}]
		});
		adapter.update([{...target,
						 items: source.items},
						{...source,
						 items: []}]);
		drag(item);
		expect(options.onStart).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({sourceListId: "B",
									 itemIds: [13]})
		);
		adapter.dispose();
	}
);
test(
	"reject duplicate bindings before detaching the previous render",
	() => {
		const {adapter, options, source, target, item} = setup();
		drag(item);
		expect(() => adapter.update([source, source])).toThrow("Duplicate list ID");
		expect(() => adapter.update([source,
									 {...target,
									  items: source.items}])).toThrow("Duplicate item ID");
		expect(() => adapter.update([source,
									 {...target,
									  element: item}])).toThrow("already registered");
		expect(options.onEnd).not.toHaveBeenCalled();
		drag(target.element,
			 "drop");
		expect(options.onCommit).toHaveBeenCalledTimes(1);
		adapter.dispose();
	}
);
test(
	"replace rendered elements and release all listeners on disposal",
	() => {
		const {adapter, source, target, item} = setup();
		const replacement = element();
		replacement.setAttribute("draggable",
								 "false");
		adapter.update([{...source,
						 items: [{element: replacement,
								  itemId: 13}]}]);
		expect(item.getAttribute("draggable")).toBeNull();
		expect(getEventListeners(target.element,
								 "drop")).toHaveLength(0);
		expect(replacement.getAttribute("draggable")).toBe("true");
		adapter.dispose();
		adapter.dispose();
		expect(replacement.getAttribute("draggable")).toBe("false");
		expect(getEventListeners(replacement,
								 "dragstart")).toHaveLength(0);
		expect(() => adapter.update([])).toThrow("disposed");
	}
);
test(
	"a render triggered by cancellation supersedes the interrupted update",
	() => {
		const replacement = element();
		const {adapter, item, source} = setup({
			onEnd: () => adapter.update([{...source,
										  items: [{element: replacement,
												   itemId: 13}]}])
		});
		drag(item);
		adapter.update([]);
		expect(item.getAttribute("draggable")).toBeNull();
		expect(replacement.getAttribute("draggable")).toBe("true");
		adapter.dispose();
	}
);
