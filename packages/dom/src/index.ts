import type {DndModel,
			 DragSelection,
			 DropIntent,
			 Id,
			 RejectionReason} from "@g-ul/dnd-core";


export interface DragSession extends DragSelection
{
	readonly sessionId: Id;
	readonly allowedEffects: readonly DropIntent["effect"][];
}


export interface DropCommit<List>
{
	readonly intent: DropIntent;
	readonly next: readonly List[];
}


export type DragOutcome = | {readonly status: "committed"}
						  | {readonly status: "cancelled"}
						  | {readonly status: "rejected"; readonly reason: RejectionReason};


export interface ControllerOptions<List, Item>
{
	readonly model: DndModel<List, Item>;
	/** Read the latest state of all lists in this controller's scope. */
	readonly getSnapshot: () => readonly List[];
	/** CSS selector for the parts of an item that may start a drag. */
	readonly handle?: string;
	/** CSS selector for excluded regions. The closest match wins, with exclusions winning ties. */
	readonly noDrag?: string;
	/** Defaults to the dragged item alone. */
	readonly getSelection?: (listId: Id,
							 itemId: Id) => readonly Id[];
	readonly onStart?: (session: DragSession) => void;
	/** Render a custom preview instead of the default line. Null clears it. */
	readonly onPreview?: (intent: DropIntent | null) => void;
	/** Called once for an accepted drop. */
	readonly onCommit: (commit: DropCommit<List>) => void;
	readonly onEnd?: (session: DragSession,
					  outcome: DragOutcome) => void;
}


/** Each registration returns an idempotent cleanup function. */
export interface DndController
{
	readonly registerList: (element: HTMLElement,
							listId: Id,
							orientation?: "vertical" | "horizontal") => () => void;
	readonly registerItem: (element: HTMLElement,
							listId: Id,
							itemId: Id) => () => void;
	/** Cancel the active session and release all registrations. Safe to repeat. */
	readonly dispose: () => void;
}


export {createController} from "./controller.js";
