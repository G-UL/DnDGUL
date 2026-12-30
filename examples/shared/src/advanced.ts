import {planDrop,
		type DndModel,
		type DropIntent} from "@dndgul/core";
import {simpleModel,
		type Card,
		type Lane} from "./simple";


export const labels = {A: "Toolbox",
					   B: "Page layout"};
const lists: readonly Lane[] = [
	{id: "A",
	 items: [{id: "T1",
			  title: "Heading"},
			 {id: "T2",
			  title: "Image"},
			 {id: "T3",
			  title: "Paragraph"}]},
	{id: "B",
	 items: []}
];
export const initial = {lists,
						copies: 0,
						changes: 0,
						status: "Ready to copy"};
export type Board = typeof initial;
export type Change = {intent: DropIntent,
					  next: readonly Lane[]};
export type Action = "Copy" |
					 "Up" |
					 "Down";


// Single-card copies use the next committed number on this board.
// A cancelled drag never consumes an ID.
export function toolboxModel(read: () => Board): DndModel<Lane, Card>
{
	return {
		...simpleModel,
		cloneItem: card => ({...card,
							 id: `C${read().copies + 1}`}),
		rules: {
			source: list => list.id === "A" ?
							{allowedEffects: ["copy"]} :
							{},
			target: list => ({disabled: list.id === "A"})
		}
	};
}


export function applyChange(board: Board,
							{intent, next}: Change): Board
{
	if (next === board.lists) return {...board,
									 status: "Order unchanged"};

	const copy = intent.effect === "copy";
	const copies = board.copies + (copy ? 1 : 0);
	const id = intent.itemIds[0];

	return {lists: next,
			copies,
			changes: board.changes + 1,
			status: copy ?
					`Copied ${id} as C${copies}.` :
					`Moved ${id}.`};
}


// Buttons use the same planner as native drops. Copies append to the layout.
export function runAction(board: Board,
						  model: DndModel<Lane, Card>,
						  list: Lane,
						  index: number,
						  action: Action)
{
	const copy = action === "Copy";
	const intent: DropIntent = {
		sourceListId: list.id,
		itemIds: [list.items[index]!.id],
		targetListId: "B",
		slot: copy ?
			  board.lists[1]!.items.length :
			  index + (action === "Up" ? -1 : 2),
		effect: copy ?
				"copy" :
				"move"
	};
	const result = planDrop(board.lists,
							intent,
							model);

	return result.ok ?
		   applyChange(board,
					   {intent,
						next: result.next}) :
		   board;
}


// Keyed rows survive reordering, but moving the node or disabling the
// pressed button can clear focus. Leave any newer focus choice alone.
export function restoreFocus(button: HTMLButtonElement)
{
	requestAnimationFrame(
		() => {
			if (!button.isConnected ||
				(document.activeElement !== document.body &&
				 document.activeElement !== button)) return ;

			const next = button.disabled ?
						 button.closest("li")?.querySelector<HTMLButtonElement>("button:enabled") :
						 button;
			next?.focus();
		}
	);
}
