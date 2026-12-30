import type {DndModel,
			 TargetPermissions} from "@dndgul/core";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "./simple";


const typedLists: readonly Lane[] = [
	{id: "A",
	 items: [{id: "T1",
			  type: "Task",
			  title: "Review page copy"},
			 {id: "N1",
			  type: "Note",
			  title: "Reader feedback"},
			 {id: "T2",
			  type: "Task",
			  locked: true,
			  title: "Approved layout"},
			 {id: "N2",
			  type: "Note",
			  title: "Color references"}]},
	{id: "B",
	 items: [{id: "T3",
			  type: "Task",
			  title: "Test navigation"},
			 {id: "T4",
			  type: "Task",
			  title: "Check contrast"}]}
];


const targets: Record<Lane["id"], TargetPermissions> = {
	A: {},
	B: {allowedTypes: ["Task"]}
};
const typesModel: DndModel<Lane, Card> = {
	...simpleModel,
	rules: {
		getItemType: card => card.type,
		source: (_, card) => ({disabled: !!card.locked}),
		target: list => targets[list.id]
	}
};


// The buttons reflect the fixture's permissions. Core checks every actual move.
export function canTransfer(card: Card,
							target: Lane)
{
	const types = targets[target.id].allowedTypes;

	return !card.locked &&
		   (!types ||
			types.includes(card.type ?? ""));
}


export function listDemo(typed: boolean)
{
	return typed ?
		   {initialLists: typedLists,
			model: typesModel} :
		   {initialLists,
			model: simpleModel};
}
