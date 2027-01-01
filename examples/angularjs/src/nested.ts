import angular,
	   {type IScope} from "angular";
import {createDndController,
		registerDnd} from "@g-ul/dnd-angularjs";
import {planDrop,
		type DropIntent} from "@g-ul/dnd-core";
import {destinations,
		initialTree,
		nestedModel,
		renameItem,
		type Column,
		type Entry} from "../../shared/src/nested";


function
editor(tree: readonly Column[],
	   id: string)
{
	const columns = destinations(tree,
								 id);
	const source = columns.find(column => column.items.some(entry => entry.id === id))!;
	const selected = source.items.find(entry => entry.id === id)!;

	return {columns,
			source,
			selected};
}


function
NestedController($scope: IScope)
{
	const initial = editor(initialTree,
						   "item-13");
	const vm = {
		version: angular.version.full,
		tree: initialTree,
		editor: initial,
		destination: initial.source.id,
		position: "",
		number: undefined as number | undefined,
		moves: 0,
		status: "Try moving Item 13 before Item 2.",
		select,
		target,
		rename,
		move,
		reset,
		controller: createDndController<Column, Entry>(
			$scope,
			{
				model: nestedModel,
				getSnapshot: (): readonly Column[] => vm.tree,
				onCommit: commit,
				onStart: ({itemIds}) => {
					select(String(itemIds[0]));
					vm.status = `Dragging ${vm.editor.selected.label}. Press Escape to cancel.`;
				},
				onEnd: (_, outcome) => {
					if (outcome.status === "cancelled") vm.status = "Move cancelled.";
					if (outcome.status === "rejected") vm.status = "Move rejected.";
				}
			}
		)
	};


	function
	select(id: string)
	{
		vm.editor = editor(vm.tree,
						   id);
		vm.destination = vm.editor.source.id;
		vm.position = "";
		const {selected} = vm.editor;
		vm.number = selected.columns ?
					undefined :
					Number(selected.label.slice("Item ".length));
	}


	function
	rename()
	{
		const {selected} = vm.editor;
		if (selected.columns ||
			vm.number === undefined ||
			vm.number === null) return ;

		const label = `Item ${vm.number}`;
		vm.tree = renameItem(vm.tree,
							 selected.id,
							 label);
		vm.editor = editor(vm.tree,
						   selected.id);
		vm.status = `Updated ${label}.`;
	}


	// A move or edit replaces column objects even when their IDs stay the same.
	function
	target(): Column | undefined
	{
		return vm.editor.columns.find(column => column.id === vm.destination);
	}


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Column[]})
	{
		if (next === vm.tree)
		{
			vm.status = "Order unchanged.";
			return ;
		}

		vm.tree = next;
		select(String(intent.itemIds[0]));
		vm.moves++;
		vm.status = `Moved ${vm.editor.selected.label} to ${vm.editor.source.label}.`;
	}


	function
	move()
	{
		const column = target();
		if (!column)
		{
			vm.status = "Move rejected.";

			return ;
		}

		const intent: DropIntent = {sourceListId: vm.editor.source.id,
									itemIds: [vm.editor.selected.id],
									targetListId: column.id,
									slot: vm.position === "" ?
										  column.items.length :
										  Number(vm.position),
									effect: "move"};
		const result = planDrop(vm.tree,
								intent,
								nestedModel);
		if (result.ok) commit({intent,
							   next: result.next});
		else vm.status = "Move rejected.";
	}


	function
	reset()
	{
		vm.tree = initialTree;
		select(initial.selected.id);
		vm.moves = 0;
		vm.status = "Original order restored.";
	}


	select(initial.selected.id);

	return vm;
}


const app = angular.module("nested",
						   [registerDnd(angular)]);
app.controller("NestedController",
			   ["$scope",
				NestedController]);
angular.bootstrap(document.querySelector("main")!,
				  [app.name],
				  {strictDi: true});
