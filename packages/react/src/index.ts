import type {Id} from "@g-ul/dnd-core";
import type {ControllerOptions} from "@g-ul/dnd-dom";
import type {RefCallback} from "react";


/** React owns the snapshot shared by all lists in this drag scope. */
export interface UseDndOptions<List, Item> extends Omit<ControllerOptions<List, Item>, "getSnapshot">
{
	readonly value: readonly List[];
}


/** Attach callback refs to existing elements and let React render their children. */
export interface DndBindings
{
	readonly listRef: (listId: Id,
					   orientation?: "vertical" | "horizontal") => RefCallback<HTMLElement>;
	readonly itemRef: (listId: Id,
					   itemId: Id) => RefCallback<HTMLElement>;
}


export {useDnd} from "./use-dnd.js";
