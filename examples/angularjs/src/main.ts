import angular,
	   {type IScope} from "angular";
import {createDndController,
		registerDnd} from "@dndgul/angularjs";
import {planDrop,
		type DropIntent} from "@dndgul/core";
import type {Card,
			 Lane} from "../../shared/src/simple";
import {canTransfer,
		listDemo} from "../../shared/src/types";


const typed = document.body.dataset.demo === "types";
const {initialLists, model} = listDemo(typed);
type Action = "up" | "down" | "transfer";


function
SimpleController($scope: IScope)
{
	const vm = {
		version: angular.version.full,
		lists: initialLists,
		moves: 0,
		status: "Ready to drag",
		canTransfer,
		other,
		move,
		reset,
		controller: createDndController<Lane, Card>(
			$scope,
			{
				model,
				getSnapshot: (): readonly Lane[] => vm.lists,
				onCommit: commit,
				onStart: ({itemIds}) => {
					vm.status = `Dragging ${itemIds[0]}. Press Escape to cancel.`;
				},
				onEnd: (_, outcome) => {
					if (outcome.status === "cancelled") vm.status = "Move cancelled.";
					if (outcome.status === "rejected") vm.status = "Move rejected.";
				}
			}
		)
	};
	let frame = 0;


	function
	other(list: Lane): Lane
	{
		return vm.lists.find(candidate => candidate.id !== list.id)!;
	}


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Lane[]},
		   action: Action = "transfer")
	{
		if (next === vm.lists)
		{
			vm.status = "Order unchanged";
			return ;
		}

		const id = intent.itemIds[0];
		const target = next.find(list => list.id === intent.targetListId)!;
		const position = target.items.findIndex(item => item.id === id) + 1;
		vm.lists = next;
		vm.moves++;
		vm.status = `Moved ${id} to List ${target.id}, position ${position}.`;

		// Wait for ng-repeat to link the moved row before restoring focus.
		const focused = document.activeElement;
		$scope.$evalAsync(
			() => {
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(
					() => {
						// A new keyboard action may already have focused another card.
						if (document.activeElement !== focused &&
							document.activeElement !== document.body) return ;

						const row = document.querySelector(`[data-item="${CSS.escape(String(id))}"]`);
						const button = row?.querySelector<HTMLButtonElement>(`.${action}:enabled`) ??
									   row?.querySelector<HTMLButtonElement>(".transfer:enabled") ??
									   row?.querySelector<HTMLButtonElement>("button:enabled");
						button?.focus();
					}
				);
			}
		);
	}


	function
	move(list: Lane,
		 card: Card,
		 index: number,
		 action: Action)
	{
		const target = action === "transfer" ?
					   other(list) :
					   list;
		// Slots are measured before the source card is removed.
		const slot = action === "transfer" ?
					 target.items.length :
					 index + (action === "up" ? -1 : 2);
		const intent: DropIntent = {sourceListId: list.id,
									itemIds: [card.id],
									targetListId: target.id,
									slot,
									effect: "move"};
		const result = planDrop(vm.lists,
								intent,
								model);
		if (result.ok) commit({intent,
							   next: result.next},
							  action);
	}


	function
	reset()
	{
		cancelAnimationFrame(frame);
		vm.lists = initialLists;
		vm.moves = 0;
		vm.status = "Original order restored.";
	}


	$scope.$on("$destroy",
			   () => cancelAnimationFrame(frame));

	return vm;
}


const app = angular.module("simple",
						   [registerDnd(angular)]);
app.controller("SimpleController",
			   ["$scope",
				SimpleController]);
angular.bootstrap(document.querySelector("main")!,
				  [app.name],
				  {strictDi: true});
