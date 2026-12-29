import {expect,
		test,
		vi} from "vitest";
import {createController} from "@dndgul/dom";
import {createDndController} from "../../../packages/angularjs/src/index";


vi.mock("@dndgul/dom",
		() => ({createController: vi.fn(() => ({}))}));


const scope = () => ({$evalAsync: vi.fn(),
					  $on: () => () => {}});
const model = {
	getListId: () => "A",
	getItems: (list: readonly number[]) => list,
	getItemId: (id: number) => id,
	withItems: (_: readonly number[], items: readonly number[]) => items
};
const session = {
	sessionId: 1,
	sourceListId: "A",
	itemIds: [13],
	allowedEffects: ["move"]
} as const;


test(
	"callbacks update state synchronously before requesting a digest",
	() => {
		const board = scope();
		const events: string[] = [];
		board.$evalAsync.mockImplementation(() => events.push("digest"));
		createDndController(board,
							{model,
							 getSnapshot: () => [[13]],
							 onStart: () => events.push("start"),
							 onPreview: () => events.push("preview"),
							 onCommit: () => events.push("commit"),
							 onEnd: () => events.push("end")});
		const [options] = vi.mocked(createController).mock.lastCall!;
		options.onStart?.(session);
		options.onPreview?.(null);
		options.onCommit({intent: {...session,
								   targetListId: "A",
								   slot: 0,
								   effect: "move"},
						  next: [[13]]});
		options.onEnd?.(session,
						{status: "committed"});
		expect(events).toEqual(["start",
								"digest",
								"preview",
								"digest",
								"commit",
								"digest",
								"end",
								"digest"]);
	}
);
test(
	"callback errors propagate after requesting a digest and the default preview stays enabled",
	() => {
		const board = scope();
		createDndController(board,
							{model,
							 getSnapshot: () => [[13]],
							 onCommit: vi.fn(),
							 onStart: () => {
								 throw new Error("Start failed");
							 }});
		const [options] = vi.mocked(createController).mock.lastCall!;
		expect(options.onPreview).toBeUndefined();
		expect(() => options.onStart?.(session)).toThrow("Start failed");
		expect(board.$evalAsync).toHaveBeenCalledOnce();
	}
);
