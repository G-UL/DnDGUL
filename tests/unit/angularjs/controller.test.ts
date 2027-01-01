import {expect,
		test,
		vi} from "vitest";
import {createController} from "@g-ul/dnd-dom";
import {createDndController} from "../../../packages/angularjs/src/index";


vi.mock("@g-ul/dnd-dom",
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
for (const first of ["destroy", "dispose"])
{
	test(
		`${first} releases the scope listener and controller once without scheduling a teardown digest`,
		() => {
			const unsubscribe = vi.fn();
			const dispose = vi.fn();
			const onEnd = vi.fn();
			const board = {$evalAsync: vi.fn(),
						   $on: vi.fn().mockReturnValue(unsubscribe)};
			vi.mocked(createController).mockImplementationOnce(
				options => ({
					registerList: vi.fn(),
					registerItem: vi.fn(),
					dispose: () => {
						dispose();
						options.onEnd?.(session,
										{status: "cancelled"});
					}
				})
			);
			const controller = createDndController(board,
												   {model,
													getSnapshot: () => [[13]],
													onCommit: vi.fn(),
													onEnd});
			expect(board.$on).toHaveBeenCalledWith("$destroy",
												   expect.any(Function));
			const destroy = board.$on.mock.calls[0]![1];
			if (first === "destroy") destroy();
			else controller.dispose();

			expect(unsubscribe).toHaveBeenCalledOnce();
			expect(dispose).toHaveBeenCalledOnce();
			// A retained listener or a second explicit cleanup must be harmless.
			destroy();
			controller.dispose();
			expect(unsubscribe).toHaveBeenCalledOnce();
			expect(dispose).toHaveBeenCalledOnce();
			expect(onEnd).toHaveBeenCalledOnce();
			expect(board.$evalAsync).not.toHaveBeenCalled();
		}
	);
}
