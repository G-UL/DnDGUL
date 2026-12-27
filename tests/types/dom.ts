import {createController,
		type ControllerOptions,
		type DndController} from "../../packages/dom/src/index";


type Card = {key: number};
type Lane = {name: string,
			 cards: readonly Card[]};


declare const model: ControllerOptions<Lane, Card>["model"];
declare const lanes: readonly Lane[];


const options: ControllerOptions<Lane, Card> = {
	model,
	getSnapshot: () => lanes,
	getSelection: (listId, itemId) => [itemId],
	onStart: session => {
		// @ts-expect-error A session preserves the selection order.
		session.itemIds.reverse();
	},
	onPreview: intent => {
		if (intent === null) return;
		const slot: number = intent.slot;
		// @ts-expect-error Preview does not provide a new snapshot.
		const next = intent.next;
	},
	onCommit: ({intent, next}) => {
		const effect: "move" | "copy" = intent.effect;
		const lane: Lane | undefined = next[0];
		// @ts-expect-error A commit cannot mutate the snapshot.
		next.pop();
	},
	onEnd: (session, outcome) => {
		if (outcome.status === "rejected")
		{
			const reason: string = outcome.reason;
		}
		else
		{
			// @ts-expect-error Only a rejected drop has a rejection reason.
			const reason = outcome.reason;
		}
	}
};


const controller: DndController = createController(options);
const list = document.createElement("ul");
const item = document.createElement("li");
const releaseList = controller.registerList(list,
											"A",
											"horizontal");
const releaseItem = controller.registerItem(item,
											"A",
											13);


// @ts-expect-error Registration requires a stable item ID.
controller.registerItem(item,
						"A");
controller.registerList(list,
						"A",
						// @ts-expect-error Only vertical and horizontal lists are supported.
						"grid");


releaseItem();
releaseList();
controller.dispose();
