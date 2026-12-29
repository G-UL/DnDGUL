import angular,
	   {type IScope} from "angular";
import {createDndController,
		registerDnd} from "@dndgul/angularjs";
import type {DropIntent} from "@dndgul/core";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "../../shared/src/simple";
import {dragMessage,
		labels,
		planTransfer,
		transferMessage} from "../../shared/src/transfer";


function
TransferController($scope: IScope)
{
	const vm = {
		version: angular.version.full,
		lists: initialLists,
		labels,
		actions: {A: "Add",
				  B: "Remove"},
		moves: 0,
		status: "Ready to transfer",
		list,
		transfer,
		reset,
		controller: createDndController<Lane, Card>(
			$scope,
			{
				model: simpleModel,
				getSnapshot: (): readonly Lane[] => vm.lists,
				onCommit: commit,
				onStart: ({itemIds}) => {
					vm.status = dragMessage(itemIds);
				},
				onEnd: (_, outcome) => {
					if (outcome.status === "cancelled") vm.status = "Move cancelled.";
					if (outcome.status === "rejected") vm.status = "Move rejected.";
				}
			}
		)
	};


	function
	list(id: Lane["id"]): Lane
	{
		return vm.lists.find(lane => lane.id === id)!;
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
		vm.lists = next;
		vm.moves++;
		vm.status = transferMessage(intent,
									target,
									"");
	}


	function
	transfer(source: Lane["id"],
			 card?: Card)
	{
		const target = source === "A" ?
					   "B" :
					   "A";
		const result = planTransfer(vm.lists,
									source,
									target,
									card ?
									[card] :
									list(source).items);
		if (!result)
		{
			vm.status = "Move rejected.";

			return ;
		}

		commit(result);

		// ng-click finishes its digest before the new row or bulk button receives focus.
		const selector = card ?
						 `[data-item="${CSS.escape(card.id)}"] .transfer` :
						 `[data-source="${target}"]`;
		queueMicrotask(() => document.querySelector<HTMLButtonElement>(selector)?.focus());
	}


	function
	reset()
	{
		vm.lists = initialLists;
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
