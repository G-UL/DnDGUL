import {expect,
		test,
		vi} from "vitest";
import {getEventListeners} from "node:events";
import {createController,
		type ControllerOptions} from "../../../packages/dom/src/index";


type Lane = {id: string,
			 items: readonly number[]};


const model: ControllerOptions<Lane, number>["model"] = {
	getListId: lane => lane.id,
	getItems: lane => lane.items,
	getItemId: item => item,
	withItems: (lane, items) => ({...lane,
								  items})
};


function
setup(overrides: Partial<ControllerOptions<Lane, number>> = {})
{
	const options: ControllerOptions<Lane, number> = {
		model,
		getSnapshot: vi.fn(() => [{id: "A",
								   items: [13,
										   14]}]),
		onStart: vi.fn(),
		onCommit: vi.fn(),
		onEnd: vi.fn(),
		...overrides
	};

	return {controller: createController(options),
			options};
}


// Use Node's event dispatch for the item, its document and the owning window.
function
element()
{
	const attributes = new Map<string, string>();

	return Object.assign(
		new EventTarget(),
		{ownerDocument: Object.assign(new EventTarget(),
									  {defaultView: new EventTarget(),
									   hidden: false}),
		 getAttribute: (name: string) => attributes.get(name) ??
										 null,
		 setAttribute: (name: string, value: string) => attributes.set(name,
																	   value),
		 removeAttribute: (name: string) => attributes.delete(name)}
	) as unknown as HTMLElement;
}


function
start(item: HTMLElement)
{
	const dataTransfer = {effectAllowed: "uninitialized",
						  setData: vi.fn()};
	const event = Object.assign(new Event("dragstart",
										  {cancelable: true}),
								{dataTransfer});
	item.dispatchEvent(event);

	return event;
}


test(
	"whole-row dragging needs no pointer listeners by default",
	() => {
		const {controller} = setup();
		const row = element();
		controller.registerItem(row,
								"A",
								13);
		expect(getEventListeners(row,
			   "pointerdown")).toHaveLength(0);
		expect(row.getAttribute("draggable")).toBe("true");
		controller.dispose();
	}
);
test(
	"handle presses respect nested registrations and release temporary listeners",
	() => {
		const {controller, options} = setup({handle: ".grip",
											 noDrag: ".editor"});
		const row = Object.assign(element(),
								  {nodeType: 1,
								   matches: () => false});
		const document = row.ownerDocument;
		row.setAttribute("draggable",
						 "true");
		controller.registerList(element(),
								"A");
		const release = controller.registerItem(row,
												"A",
												13);
		const nested = Object.assign(element(),
									 {nodeType: 1});
		controller.registerList(nested,
								"B");
		const grip = {nodeType: 1,
					  matches: (selector: string) => selector === ".grip"};
		const editor = {nodeType: 1,
						matches: (selector: string) => selector === ".editor"};

		function
		press(...path: object[])
		{
			row.dispatchEvent(Object.assign(new Event("pointerdown"),
											{button: 0,
											 isPrimary: true,
											 composedPath: () => [...path,
																  row]}));
		}

		press(grip, nested);
		expect(row.draggable).toBe(false);
		press(editor, grip);
		expect(row.draggable).toBe(false);
		press({nodeType: 1,
			   matches: () => true});
		expect(row.draggable).toBe(false);
		expect(start(row).defaultPrevented).toBe(false);
		expect(options.onStart).not.toHaveBeenCalled();

		press(grip,
			  editor);
		expect(row.draggable).toBe(true);
		document.dispatchEvent(new Event("pointerup"));
		expect(row.draggable).toBe(false);
		press(grip);
		document.dispatchEvent(new Event("pointercancel"));
		expect(row.draggable).toBe(false);
		press(grip);
		expect(getEventListeners(document, "pointerup")).toHaveLength(1);
		release();
		expect(row.getAttribute("draggable")).toBe("true");
		expect(getEventListeners(row,
								 "pointerdown")).toHaveLength(0);
		expect(getEventListeners(document,
								 "pointerup")).toHaveLength(0);
		expect(getEventListeners(document,
								 "pointercancel")).toHaveLength(0);
		expect(getEventListeners(document.defaultView!,
								 "blur")).toHaveLength(0);
		controller.dispose();
	}
);
test(
	"items can attach before their list and survive its removal",
	() => {
		const {controller, options} = setup();
		const releaseItem = controller.registerItem(element(),
													"A",
													13);
		const releaseList = controller.registerList(element(),
													"A",
													"horizontal");
		releaseList();
		controller.registerList(element(),
								"A");
		expect(() => controller.registerItem(element(),
											 "B",
											 13)).toThrow("Duplicate item ID");
		releaseItem();
		controller.registerItem(element(),
								"B",
								13);
		controller.dispose();
		expect(options.getSnapshot).not.toHaveBeenCalled();
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(options.onEnd).not.toHaveBeenCalled();
	}
);
test(
	"failed registrations reserve neither the new element nor the new ID",
	() => {
		const {controller} = setup();
		const list = element();
		const other = element();
		controller.registerList(list,
								0);
		expect(() => controller.registerList(other,
											 0)).toThrow("Duplicate list ID");
		expect(() => controller.registerItem(list,
											 0,
											 0)).toThrow("already registered");
		controller.registerItem(other,
								0,
								0);
		controller.dispose();
	}
);
test(
	"stale cleanup cannot remove a replacement using the same element and ID",
	() => {
		const {controller} = setup();
		const list = element();
		const release = controller.registerList(list,
												"A");
		release();
		const replace = controller.registerList(list,
												"A");
		release();
		expect(() => controller.registerList(element(),
											 "A")).toThrow("Duplicate list ID");
		expect(() => controller.registerList(list,
											 "B")).toThrow("already registered");
		replace();
		controller.dispose();
	}
);
test(
	"disposal closes only its own controller and cleanup is safe to repeat",
	() => {
		const {controller} = setup();
		const other = setup().controller;
		const release = controller.registerList(element(),
												"A");
		other.registerList(element(),
						   "A");
		controller.dispose();
		controller.dispose();
		release();
		release();
		expect(() => controller.registerList(element(),
											 "A")).toThrow("disposed");
		expect(() => controller.registerItem(element(),
											 "A",
											 13)).toThrow("disposed");
		expect(() => other.registerList(element(),
										"A")).toThrow("Duplicate list ID");
		other.dispose();
	}
);
test(
	"dragend cancels once and a new drag gets a fresh session",
	() => {
		const {controller, options} = setup();
		const item = element();
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		const event = start(item);
		expect(event.defaultPrevented).toBe(false);
		expect(event.dataTransfer.effectAllowed).toBe("move");
		expect(event.dataTransfer.setData).toHaveBeenCalledWith("application/x-dndgul",
															   "internal");
		expect(options.onStart).toHaveBeenCalledWith({sessionId: 1,
													  sourceListId: "A",
													  itemIds: [13],
													  allowedEffects: ["move"]});
		expect(start(item).defaultPrevented).toBe(true);
		item.dispatchEvent(new Event("dragend"));
		item.dispatchEvent(new Event("dragend"));
		expect(options.onEnd).toHaveBeenCalledTimes(1);
		expect(options.onEnd).toHaveBeenCalledWith(expect.objectContaining({sessionId: 1}),
												   {status: "cancelled"});
		start(item);
		expect(options.onStart).toHaveBeenLastCalledWith(expect.objectContaining({sessionId: 2}));
		controller.dispose();
		expect(options.onEnd).toHaveBeenCalledTimes(2);
		expect(options.onCommit).not.toHaveBeenCalled();
	}
);
test(
	"capture ordered IDs and intersect source permissions without cloning",
	() => {
		const selection = [14,
						   13];
		const cloneItem = vi.fn((item: number) => item + 100);
		const {controller, options} = setup({
			getSelection: () => selection,
			model: {
				...model,
				cloneItem,
				rules: {
					source: (list, item) => item === 14 ?
											{allowedEffects: ["copy"]} :
											{}
				}
			}
		});
		const item = element();
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		expect(start(item).dataTransfer.effectAllowed).toBe("copy");
		selection.reverse();
		expect(options.onStart).toHaveBeenCalledWith(expect.objectContaining({
			itemIds: [14,
					  13],
			allowedEffects: ["copy"]
		}));
		expect(cloneItem).not.toHaveBeenCalled();
		controller.dispose();
	}
);
test(
	"resolve a nested source and check current permissions on every drag",
	() => {
		const child = {id: "A",
					   items: [13]};
		const source = vi.fn().mockReturnValueOnce(
			{disabled: true}
		).mockReturnValueOnce(
			{allowedEffects: ["copy"]}
		).mockImplementationOnce(
			() => {throw new Error("disabled");}
		).mockReturnValue({});
		const {controller, options} = setup({
			getSnapshot: () => [{id: "root",
								 items: [1]}],
			model: {
				...model,
				rules: {source},
				children: {
					getLists: item => item === 1 ?
									  [child] :
									  [],
					withLists: item => item
				}
			}
		});
		const item = element();
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		for (let attempt = 0; attempt < 3; attempt++)
		{
			expect(start(item).defaultPrevented).toBe(true);
		}

		expect(start(item).defaultPrevented).toBe(false);
		expect(source).toHaveBeenCalledWith(child,
											13);
		expect(options.onStart).toHaveBeenCalledTimes(1);
		controller.dispose();
	}
);
test.each([
	{ids: []},
	{ids: [14]},
	{ids: [13,
		   13]},
	{ids: [13,
		   99]}
])(
	"reject invalid selection $ids before starting",
	({ids}) => {
		const {controller, options} = setup({getSelection: () => ids});
		const item = element();
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		expect(start(item).defaultPrevented).toBe(true);
		controller.dispose();
		expect(options.onStart).not.toHaveBeenCalled();
		expect(options.onEnd).not.toHaveBeenCalled();
	}
);
test(
	"release restores the original attribute and removes drag listeners",
	() => {
		const {controller, options} = setup();
		const item = element();
		item.setAttribute("draggable",
						  "false");
		const release = controller.registerItem(item,
												"A",
												13);
		expect(item.getAttribute("draggable")).toBe("true");
		expect(start(item).defaultPrevented).toBe(true);
		controller.registerList(element(),
								"A");
		start(item);
		release();
		expect(item.getAttribute("draggable")).toBe("false");
		expect(start(item).defaultPrevented).toBe(false);
		item.dispatchEvent(new Event("dragend"));
		expect(options.onStart).toHaveBeenCalledTimes(1);
		expect(options.onEnd).toHaveBeenCalledTimes(1);
		controller.dispose();
	}
);
test(
	"a later dragstart veto ends the session without waiting for dragend",
	() => {
		vi.useFakeTimers();
		try
		{
			const {controller, options} = setup();
			const item = element();
			const releaseList = controller.registerList(element(),
														"A");
			controller.registerItem(item,
									"A",
									13);
			item.addEventListener("dragstart",
								  event => event.preventDefault(),
								  {once: true});
			start(item);
			vi.runAllTimers();
			expect(options.onEnd).toHaveBeenCalledTimes(1);
			expect(start(item).defaultPrevented).toBe(false);
			releaseList();
			controller.dispose();
			vi.runAllTimers();
			expect(item.getAttribute("draggable")).toBeNull();
			expect(options.onEnd).toHaveBeenCalledTimes(2);
			expect(options.onCommit).not.toHaveBeenCalled();
		}
		finally
		{
			vi.useRealTimers();
		}
	}
);


function
hover(list: HTMLElement,
	  clientY: number,
	  ctrlKey = false)
{
	const event = Object.assign(new Event("dragover",
										  {cancelable: true}),
								{clientY,
								 ctrlKey,
								 dataTransfer: {dropEffect: "none"}});
	list.dispatchEvent(event);

	return event;
}


test(
	"preview changes only when the slot or effect changes and never commits",
	() => {
		const onPreview = vi.fn();
		const cloneItem = vi.fn((item: number) => item + 100);
		const {controller, options} = setup({onPreview,
											 model: {...model,
													 cloneItem}});
		const item = Object.assign(element(),
								   {getBoundingClientRect: () => ({top: 10,
																   height: 20})});
		const list = Object.assign(element(),
								   {children: [item]});
		controller.registerList(list,
								"A");
		controller.registerItem(item,
								"A",
								13);
		expect(hover(list,
					 0).defaultPrevented).toBe(false);
		start(item);
		expect(hover(list,
					 10).defaultPrevented).toBe(true);
		expect(hover(list,
					 15).dataTransfer.dropEffect).toBe("move");
		expect(onPreview).toHaveBeenCalledTimes(1);
		expect(onPreview).toHaveBeenCalledWith({sourceListId: "A",
												itemIds: [13],
												targetListId: "A",
												slot: 0,
												effect: "move"});
		hover(list, 20);
		expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({slot: 1}));
		expect(hover(list,
					 20,
					 true).dataTransfer.dropEffect).toBe("copy");
		expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({effect: "copy"}));
		// Unrestricted flat previews only need the snapshot taken at drag start.
		expect(options.getSnapshot).toHaveBeenCalledTimes(1);
		item.dispatchEvent(new Event("dragend"));
		controller.dispose();
		expect(onPreview).toHaveBeenCalledTimes(4);
		expect(onPreview).toHaveBeenLastCalledWith(null);
		expect(cloneItem).not.toHaveBeenCalled();
		expect(options.onCommit).not.toHaveBeenCalled();
	}
);
test(
	"leaving an empty target clears its preview without ending the session",
	() => {
		const onPreview = vi.fn();
		const {controller, options} = setup({onPreview});
		const item = element();
		const target = Object.assign(element(),
									 {children: [],
									  contains: () => true});
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		const release = controller.registerList(target,
												"B");
		start(item);
		hover(target,
			  40);
		expect(onPreview).toHaveBeenCalledWith(expect.objectContaining({targetListId: "B",
																	   slot: 0}));
		target.dispatchEvent(Object.assign(new Event("dragleave"),
										   {relatedTarget: {nodeType: 1}}));
		expect(onPreview).toHaveBeenCalledTimes(1);
		target.dispatchEvent(new Event("dragleave"));
		target.dispatchEvent(new Event("dragleave"));
		expect(onPreview).toHaveBeenCalledTimes(2);
		expect(onPreview).toHaveBeenLastCalledWith(null);
		hover(target,
			  40);
		release();
		expect(hover(target,
					 40).defaultPrevented).toBe(false);
		expect(onPreview).toHaveBeenCalledTimes(4);
		expect(onPreview).toHaveBeenLastCalledWith(null);
		expect(options.onEnd).not.toHaveBeenCalled();
		controller.dispose();
	}
);
test(
	"dispose clears an active preview exactly once before ending the session",
	() => {
		const calls: string[] = [];
		const {controller} = setup({
			onPreview: intent => calls.push(intent ?
											"preview" :
											"clear"),
			onEnd: () => calls.push("end")
		});
		const list = Object.assign(element(),
								   {children: []});
		const item = element();
		controller.registerList(list,
								"A");
		controller.registerItem(item,
								"A",
								13);
		start(item);
		hover(list,
			  0);
		controller.dispose();
		controller.dispose();
		expect(calls).toEqual(["preview",
							   "clear",
							   "end"]);
	}
);
test(
	"reuse a horizontal overlay outside the list and reposition it after scrolling",
	() => {
		const {controller} = setup();
		const marker = {style: {},
						setAttribute: vi.fn(),
						remove: vi.fn()};
		const append = vi.fn();
		const rect = {top: 20,
					  left: 40,
					  width: 200,
					  height: 60};
		const target = Object.assign(element(),
									 {children: [],
									  getBoundingClientRect: () => rect,
									  ownerDocument: {body: {append},
													  createElement: () => marker}});
		const item = element();
		controller.registerList(element(),
								"A");
		controller.registerItem(item,
								"A",
								13);
		controller.registerList(target,
								"B",
								"horizontal");
		start(item);
		for (const left of [40, 15])
		{
			rect.left = left;
			target.dispatchEvent(Object.assign(new Event("dragover"),
											   {clientX: 80,
												dataTransfer: {}}));
			expect(marker.style).toMatchObject({left: `${left - 1}px`,
												top: "20px",
												width: "2px",
												height: "60px",
												pointerEvents: "none"});
		}

		expect(append).toHaveBeenCalledExactlyOnceWith(marker);
		expect(target.children).toHaveLength(0);
		item.dispatchEvent(new Event("dragend"));
		controller.dispose();
		expect(marker.remove).toHaveBeenCalledTimes(1);
	}
);


function
drop(list: HTMLElement,
	 clientY: number,
	 ctrlKey = false,
	 marker = "internal")
{
	const event = Object.assign(
		new Event("drop",
				  {cancelable: true}),
		{clientY,
		 ctrlKey,
		 dataTransfer: {dropEffect: "none",
						getData: (type: string) => type === "application/x-dndgul" ?
												   marker :
												   ""}}
	);
	list.dispatchEvent(event);

	return event;
}


function
board(overrides: Partial<ControllerOptions<Lane, number>> = {})
{
	const snapshot = [{id: "A", items: [13,
										14]},
					  {id: "B", items: [15]}];
	const {controller, options} = setup({getSnapshot: () => snapshot,
										 onPreview: vi.fn(),
										 ...overrides});
	const card = (top: number) => Object.assign(
		element(),
		{getBoundingClientRect: () => ({top,
										height: 20})}
	);
	const item = card(0);
	const second = card(20);
	const third = card(0);
	const source = Object.assign(element(),
								 {children: [item,
											 second]});
	const target = Object.assign(element(),
								 {children: [third]});
	controller.registerList(source,
							"A");
	controller.registerList(target,
							"B");
	const release = controller.registerItem(item,
											"A",
											13);
	controller.registerItem(second,
							"A",
							14);
	controller.registerItem(third,
							"B",
							15);

	return {controller,
			options,
			snapshot,
			source,
			target,
			item,
			release};
}


test(
	"flat previews recheck permissions in the same slot without cloning or writing",
	() => {
		let locked = false;
		const cloneItem = vi.fn((id: number) => id + 100);
		const withItems = vi.fn(model.withItems);
		const {controller, options, target, item} = board({
			model: {...model,
					cloneItem,
					withItems,
					rules: {target: () => ({disabled: locked,
											allowedEffects: ["copy"]})}}
		});
		const copy = () => hover(target,
								0,
								true).dataTransfer.dropEffect;
		start(item);
		expect(copy()).toBe("copy");
		locked = true;
		expect(copy()).toBe("none");
		expect(options.onPreview).toHaveBeenLastCalledWith(null);
		locked = false;
		expect(hover(target,
					 0).dataTransfer.dropEffect).toBe("none");
		expect(options.onPreview).toHaveBeenCalledTimes(2);
		expect(copy()).toBe("copy");
		expect(options.onPreview).toHaveBeenCalledTimes(3);
		locked = true;
		expect(drop(target,
					0,
					true).dataTransfer.dropEffect).toBe("none");
		controller.dispose();
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(cloneItem).not.toHaveBeenCalled();
		expect(withItems).not.toHaveBeenCalled();
	}
);
test(
	"drop recalculates the slot and commits once even if rendering detaches the source",
	() => {
		const onCommit = vi.fn(() => release());
		const {controller, options, snapshot, target, item, release} = board({onCommit});
		start(item);
		hover(target,
			  0);
		expect(options.onPreview).toHaveBeenCalledWith(expect.objectContaining({slot: 0}));
		const event = drop(target,
						   20);
		expect(event.defaultPrevented).toBe(true);
		expect(event.dataTransfer.dropEffect).toBe("move");
		expect(onCommit).toHaveBeenCalledWith({
			intent: {sourceListId: "A",
					 itemIds: [13],
					 targetListId: "B",
					 slot: 1,
					 effect: "move"},
			next: [{id: "A",
					items: [14]},
				   {id: "B",
					items: [15,
							13]}]
		});
		expect(snapshot[0]?.items).toEqual([13,
											14]);
		expect(snapshot[1]?.items).toEqual([15]);
		expect(options.onPreview).toHaveBeenLastCalledWith(null);
		drop(target, 0);
		item.dispatchEvent(new Event("dragend"));
		controller.dispose();
		expect(onCommit).toHaveBeenCalledTimes(1);
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "committed"});
	}
);
test(
	"same-list moves leave source removal and slot adjustment to Core",
	() => {
		const {controller, options, source, item} = board();
		start(item);
		drop(source, 50);
		expect(options.onCommit).toHaveBeenCalledWith({
			intent: expect.objectContaining({slot: 2}),
			next: [{id: "A",
					items: [14,
							13]},
				   {id: "B",
					items: [15]}]
		});
		controller.dispose();
	}
);
test(
	"copy an ordered selection using the modifier at drop time",
	() => {
		const cloneItem = vi.fn((id: number) => id + 100);
		const {controller, options, target, item} = board({
			model: {...model,
					cloneItem},
			getSelection: () => [14,
								 13]
		});
		start(item);
		hover(target,
			  0);
		expect(cloneItem).not.toHaveBeenCalled();
		expect(drop(target,
					0,
					true).dataTransfer.dropEffect).toBe("copy");
		expect(options.onCommit).toHaveBeenCalledWith({
			intent: expect.objectContaining({effect: "copy",
											 itemIds: [14,
													   13]}),
			next: [{id: "A",
					items: [13,
							14]},
				   {id: "B",
					items: [114,
							113,
							15]}]
		});
		expect(cloneItem).toHaveBeenCalledTimes(2);
		controller.dispose();
	}
);
test.each([
	{reason: "stale-source",
	 lists: [{id: "A",
			  items: []},
			 {id: "B",
			  items: [15]}]},
	{reason: "missing-target",
	 lists: [{id: "A",
			  items: [13]}]},
	{reason: "invalid-slot",
	 lists: [{id: "A",
			  items: [13]},
			 {id: "B",
			  items: []}]},
	{reason: "forbidden",
	 lists: [{id: "A",
			  items: [13]},
			 {id: "B",
			  items: [99]}]}
])(
	"revalidate the current snapshot and reject $reason without committing",
	({reason, lists}) => {
		let current = [{id: "A",
						items: [13,
								14]},
					   {id: "B",
						items: [15]}];
		const {controller, options, target, item} = board({
			getSnapshot: () => current,
			model: {...model,
					rules: {target: list => ({disabled: list.items.includes(99)})}}
		});
		start(item);
		hover(target,
			  20);
		current = lists;
		expect(drop(target,
					20).dataTransfer.dropEffect).toBe("none");
		item.dispatchEvent(new Event("dragend"));
		controller.dispose();
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(options.onPreview).toHaveBeenLastCalledWith(null);
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "rejected",
															   reason});
	}
);
test(
	"ignore external drops and transfers without a matching local session",
	() => {
		const {controller, options, target, item} = board();
		expect(drop(target,
					0).defaultPrevented).toBe(false);
		start(item);
		expect(drop(target,
					0,
					false,
					"").defaultPrevented).toBe(false);
		item.dispatchEvent(new Event("dragend"));
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "cancelled"});
		controller.dispose();
	}
);


function
expectReleased(document: Document)
{
	expect(getEventListeners(document,
							 "keydown")).toHaveLength(0);
	expect(getEventListeners(document,
							 "visibilitychange")).toHaveLength(0);
	const view = document.defaultView;
	if (!view) throw new Error("Missing test window");

	expect(getEventListeners(view,
							 "blur")).toHaveLength(0);
	expect(getEventListeners(view,
							 "pagehide")).toHaveLength(0);
}


test.each(["Escape",
		   "blur",
		   "pagehide",
		   "visibilitychange"])(
	"%s clears the preview and cancels once before the next drag",
	(reason) => {
		const {controller, options, item, target} = board();
		const document = item.ownerDocument;
		const view = document.defaultView;
		if (!view) throw new Error("Missing test window");

		expectReleased(document);
		start(item);
		hover(target,
			  0);
		if (reason === "Escape")
		{
			document.dispatchEvent(Object.assign(new Event("keydown"),
												 {key: "Escape"}));
		}
		else if (reason === "visibilitychange")
		{
			Object.assign(document,
						  {hidden: true});
			document.dispatchEvent(new Event(reason));
			Object.assign(document,
						  {hidden: false});
		}
		else view.dispatchEvent(new Event(reason));

		expectReleased(document);
		expect(options.onPreview).toHaveBeenLastCalledWith(null);
		expect(drop(target,
					0).defaultPrevented).toBe(false);
		item.dispatchEvent(new Event("dragend"));
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "cancelled"});
		expect(start(item).defaultPrevented).toBe(false);
		drop(target,
			 0);
		expect(options.onCommit).toHaveBeenCalledTimes(1);
		expectReleased(document);
		controller.dispose();
	}
);
test(
	"other keys and a visible document leave the session active",
	() => {
		const {controller, options, item, target} = board();
		const document = item.ownerDocument;
		start(item);
		document.dispatchEvent(Object.assign(new Event("keydown"),
											 {key: "Control"}));
		document.dispatchEvent(new Event("visibilitychange"));
		expect(options.onEnd).not.toHaveBeenCalled();
		drop(target,
			 0);
		expect(options.onCommit).toHaveBeenCalledTimes(1);
		expectReleased(document);
		controller.dispose();
	}
);
test(
	"dispose removes interruption listeners and the pending dragstart check",
	() => {
		vi.useFakeTimers();
		try
		{
			const {controller, item} = board();
			start(item);
			expect(vi.getTimerCount()).toBe(1);
			controller.dispose();
			expectReleased(item.ownerDocument);
			expect(vi.getTimerCount()).toBe(0);
		}
		finally
		{
			vi.useRealTimers();
		}
	}
);
test(
	"a failed preview cleanup cancels the session and allows another drag",
	() => {
		const {controller, options, item, target} = board({
			onPreview: intent => {
				if (!intent) throw new Error("Preview cleanup failed");
			}
		});
		start(item);
		hover(target,
			  0);
		// Invoke directly because EventTarget reports listener errors asynchronously.
		const [leave] = getEventListeners(target,
										  "dragleave");
		if (!leave) throw new Error("Missing dragleave listener");

		expect(() => leave.call(target,
								new Event("dragleave"))).toThrow("Preview cleanup failed");
		expectReleased(item.ownerDocument);
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "cancelled"});
		expect(options.onCommit).not.toHaveBeenCalled();
		expect(start(item).defaultPrevented).toBe(false);
		controller.dispose();
	}
);
test(
	"a failed transfer read clears the preview and releases the session",
	() => {
		const {controller, options, item, target} = board();
		start(item);
		hover(target,
			  0);
		const [handleDrop] = getEventListeners(target,
											   "drop");
		if (!handleDrop) throw new Error("Missing drop listener");

		const event = Object.assign(
			new Event("drop"),
			{dataTransfer: {getData: () => {throw new Error("Transfer unavailable");}}}
		);
		expect(() => handleDrop.call(target,
									 event)).toThrow("Transfer unavailable");
		expectReleased(item.ownerDocument);
		expect(options.onPreview).toHaveBeenLastCalledWith(null);
		expect(options.onCommit).not.toHaveBeenCalled();
		item.dispatchEvent(new Event("dragend"));
		controller.dispose();
		expect(options.onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
															  {status: "cancelled"});
	}
);


type Folder = {id: number,
			   columns?: readonly Column[]};
type Column = {id: string,
			   items: readonly Folder[]};


function
nested(disabled: string[] = [])
{
	const card = {id: 13};
	const child = {id: "child",
				   items: []};
	const folder = {id: 3,
					columns: [child]};
	const snapshot = [{id: "root",
					   items: [card,
							   folder]}];
	const onPreview = vi.fn();
	const onCommit = vi.fn();
	const onEnd = vi.fn();
	const cloneItem = vi.fn((item: Folder) => ({id: item.id + 100}));
	const withItems = vi.fn((list: Column, items: readonly Folder[]) => ({...list,
																		  items}));
	const controller = createController<Column, Folder>({
		getSnapshot: () => snapshot,
		onPreview,
		onCommit,
		onEnd,
		model: {
			getListId: list => list.id,
			getItems: list => list.items,
			getItemId: item => item.id,
			withItems,
			cloneItem,
			children: {
				getLists: item => item.columns ?? [],
				withLists: (item, columns) => ({...item,
												columns})
			},
			rules: {
				target: list => ({disabled: disabled.includes(list.id)})
			}
		}
	});
	const item = Object.assign(element(),
							   {getBoundingClientRect: () => ({top: 0,
															   height: 20})});
	const container = Object.assign(element(),
									{getBoundingClientRect: () => ({top: 20,
																	height: 80})});
	const root = Object.assign(element(),
							   {children: [item,
										   container]});
	Object.assign(container,
				  {parentElement: root});
	const target = Object.assign(element(),
								 {children: [],
								  parentElement: container});
	controller.registerList(root,
							"root");
	controller.registerItem(item,
							"root",
							13);
	controller.registerItem(container,
							"root",
							3);
	controller.registerList(target,
							"child");

	return {controller,
			item,
			container,
			target,
			onPreview,
			onCommit,
			onEnd,
			withItems,
			cloneItem};
}


test(
	"preview and commit to the deepest eligible list without rebuilding on hover",
	() => {
		const {controller, item, target, onPreview, onCommit, withItems} = nested();
		start(item);
		hover(target,
			  90);
		expect(onPreview).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({targetListId: "child",
																				  slot: 0}));
		expect(withItems).not.toHaveBeenCalled();
		drop(target,
			 90);
		expect(onCommit).toHaveBeenCalledExactlyOnceWith({
			intent: expect.objectContaining({targetListId: "child"}),
			next: [{id: "root",
					items: [{id: 3,
							 columns: [{id: "child",
										items: [{id: 13}]}]}]}]
		});
		controller.dispose();
	}
);
test(
	"skip a disabled child and measure the parent slot from its own items",
	() => {
		const {controller, item, target, onPreview, onCommit} = nested(["child"]);
		start(item);
		hover(target,
			  90);
		const intent = expect.objectContaining({targetListId: "root",
												slot: 2});
		expect(onPreview).toHaveBeenCalledExactlyOnceWith(intent);
		drop(target,
			 90);
		expect(onCommit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({intent}));
		controller.dispose();
	}
);
test(
	"recheck permissions at drop and clone only for the final target",
	() => {
		const disabled: string[] = [];
		const {controller, item, target, onCommit, cloneItem} = nested(disabled);
		start(item);
		hover(target,
			  90,
			  true);
		expect(cloneItem).not.toHaveBeenCalled();
		disabled.push("child");
		drop(target,
			 90,
			 true);
		expect(cloneItem).toHaveBeenCalledTimes(1);
		expect(onCommit).toHaveBeenCalledExactlyOnceWith({
			intent: expect.objectContaining({targetListId: "root",
											 effect: "copy"}),
			next: expect.any(Array)
		});
		controller.dispose();
	}
);
test.each(["cycle",
		   "forbidden"])(
	"a nested %s has no preview and cannot commit through an ancestor",
	(reason) => {
		const disabled = reason === "cycle" ?
						 [] :
						 ["child", "root"];
		const {controller, container, item, target, onPreview, onCommit, onEnd} = nested(disabled);
		start(reason === "cycle" ?
			  container :
			  item);
		expect(hover(target,
					 90).dataTransfer.dropEffect).toBe("none");
		expect(onPreview).not.toHaveBeenCalled();
		drop(target,
			 90);
		expect(onCommit).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
													  {status: "rejected",
													   reason});
		controller.dispose();
	}
);
test(
	"an invalid clone cannot retry the drop on a parent",
	() => {
		const {controller, item, target, cloneItem, onCommit, onEnd} = nested();
		cloneItem.mockReturnValue({id: 13});
		start(item);
		hover(target,
			  90,
			  true);
		expect(cloneItem).not.toHaveBeenCalled();
		drop(target,
			 90,
			 true);
		expect(cloneItem).toHaveBeenCalledTimes(1);
		expect(onCommit).not.toHaveBeenCalled();
		expect(onEnd).toHaveBeenCalledExactlyOnceWith(expect.anything(),
													  {status: "rejected",
													   reason: "invalid-copy"});
		controller.dispose();
	}
);
