import angular,
	   {type IScope} from "angular";
import {createDndController,
		registerDnd} from "@g-ul/dnd-angularjs";
import type {DropIntent,
			 Id} from "@g-ul/dnd-core";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "../../shared/src/simple";
import {checkedCards,
		dragMessage,
		dragSelection,
		emptySearch,
		filterLists,
		labels,
		matches,
		planTransfer,
		resolveTransferDrop,
		transferMessage} from "../../shared/src/transfer";


function
TransferController($scope: IScope)
{
	const vm = {
		version: angular.version.full,
		lists: initialLists,
		visible: initialLists,
		search: {...emptySearch},
		checked: new Set<string>(),
		dragging: new Set<Id>(),
		labels,
		actions: {A: "Add",
				  B: "Remove"},
		moves: 0,
		status: "Ready to transfer",
		list,
		refresh,
		count,
		toggle,
		batch,
		allLabel,
		transfer,
		reset,
		controller: createDndController<Lane, Card>(
			$scope,
			{
				model: simpleModel,
				getSnapshot: (): readonly Lane[] => vm.visible,
				getSelection: (listId, itemId): readonly Id[] => {
					return dragSelection(vm.visible,
										 vm.checked,
										 listId,
										 itemId);
				},
				onCommit: drop => {
					const result = resolveTransferDrop(vm.lists,
													   vm.visible,
													   drop);
					if (result) commit(result);
					else vm.status = "Move rejected.";
				},
				onStart: ({itemIds}) => {
					vm.dragging = new Set(itemIds);
					vm.status = dragMessage(itemIds);
				},
				onEnd: (_, outcome) => {
					vm.dragging.clear();
					if (outcome.status === "cancelled") vm.status = "Move cancelled.";
					if (outcome.status === "rejected") vm.status = "Move rejected.";
				}
			}
		)
	};


	function
	list(id: Lane["id"]): Lane
	{
		return vm.visible.find(lane => lane.id === id)!;
	}


	function
	refresh()
	{
		vm.visible = filterLists(vm.lists,
								 vm.search);
	}


	function
	count(lane: Lane)
	{
		const total = vm.lists.find(source => source.id === lane.id)!.items.length;

		return vm.search[lane.id].trim() ?
			   `${lane.items.length} of ${total}` :
			   String(total);
	}


	function
	toggle(id: string)
	{
		if (vm.checked.has(id)) vm.checked.delete(id);
		else vm.checked.add(id);
	}


	function
	batch(source: Lane["id"])
	{
		return checkedCards(list(source),
							vm.checked);
	}


	function
	allLabel(source: Lane["id"])
	{
		const label = `${vm.actions[source]} All`;

		return vm.search[source].trim() ?
			   `${label} Matches (${list(source).items.length})` :
			   label;
	}


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Lane[]})
	{
		if (next === vm.lists)
		{
			vm.status = "Order unchanged.";

			return ;
		}

		const target = next.find(lane => lane.id === intent.targetListId)!;
		if (intent.sourceListId !== intent.targetListId)
		{
			for (const id of intent.itemIds) vm.checked.delete(String(id));
		}

		vm.lists = next;
		refresh();
		vm.moves++;
		vm.status = transferMessage(intent,
									target,
									vm.search[target.id]);
	}


	function
	transfer(source: Lane["id"],
			 choice: Card | "all" | "checked")
	{
		const target = source === "A" ?
					   "B" :
					   "A";
		const cards = choice === "all" ?
					  list(source).items :
					  choice === "checked" ?
					  batch(source) :
					  [choice];
		const first = cards[0];
		if (!first) return ;

		const result = planTransfer(vm.lists,
									source,
									target,
									cards);
		if (!result)
		{
			vm.status = "Move rejected.";

			return ;
		}

		commit(result);

		// ng-click finishes its digest before the new row or bulk button receives focus.
		const control = choice === "checked" ?
						"input" :
						".transfer";
		let selector = choice === "all" ?
					   `[data-source="${target}"]` :
					   `[data-item="${CSS.escape(first.id)}"] ${control}`;
		if (!matches(first, vm.search[target])) selector = `#search-${target}`;

		queueMicrotask(() => document.querySelector<HTMLElement>(selector)?.focus());
	}


	function
	reset()
	{
		vm.lists = initialLists;
		vm.search = {...emptySearch};
		vm.checked.clear();
		refresh();
		vm.moves = 0;
		vm.status = "Original order restored.";
	}


	return vm;
}


const app = angular.module("transfer",
						   [registerDnd(angular)]);
app.controller("TransferController",
			   ["$scope",
				TransferController]);
angular.bootstrap(document.querySelector("main")!,
				  [app.name],
				  {strictDi: true});
