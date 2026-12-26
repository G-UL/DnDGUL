import {expect,
		test,
		vi} from "vitest";
import {createController,
		type ControllerOptions} from "../../../packages/dom/src/index";


type Lane = {id: string,
			 items: readonly number[]};


function
setup()
{
	const options: ControllerOptions<Lane, number> = {
		model: {
			getListId: lane => lane.id,
			getItems: lane => lane.items,
			getItemId: item => item,
			withItems: (lane, items) => ({...lane, items})
		},
		getSnapshot: vi.fn(() => []),
		onCommit: vi.fn(),
		onEnd: vi.fn()
	};

	return {controller: createController(options),
			options};
}


// Registration only needs element identity. No browser globals in Vitest.
function
element()
{
	return Object.freeze({}) as HTMLElement;
}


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
