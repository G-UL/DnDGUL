export type Id = string | number;


/** Access application data without requiring a particular list or item shape. */
export interface DndModel<List, Item>
{
	readonly getListId: (list: List) => Id;
	readonly getItemId: (item: Item) => Id;
	readonly getItems: (list: List) => readonly Item[];
	/** Return a replacement list without modifying the original. */
	readonly withItems: (list: List,
						 items: readonly Item[]) => List;
	/** Return a new subtree with fresh item and list IDs, leaving the template unchanged. */
	readonly cloneItem?: (item: Item) => Item;
	readonly children?: {
		readonly getLists: (item: Item) => readonly List[];
		readonly withLists: (item: Item,
							 lists: readonly List[]) => Item;
	};
}


export interface DragSelection
{
	readonly sourceListId: Id;
	/** Stable IDs in the order they should be inserted. */
	readonly itemIds: readonly Id[];
}


export interface DropIntent extends DragSelection
{
	readonly targetListId: Id;
	/** Zero-based insertion position in the target before source removal. */
	readonly slot: number;
	readonly effect: "move" | "copy";
}


export type RejectionReason = | "invalid-selection"
							  | "stale-source"
							  | "missing-target"
							  | "invalid-slot"
							  | "cycle"
							  | "forbidden"
							  | "invalid-copy";


export type PlanResult<List> = | {readonly ok: true; readonly next: readonly List[]}
							   | {readonly ok: false; readonly reason: RejectionReason};


export {planDrop} from "./plan-drop.js";
