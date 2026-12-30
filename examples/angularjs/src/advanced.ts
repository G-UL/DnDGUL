import angular,
	   {type IScope} from "angular";
import {createDndController,
		registerDnd} from "@dndgul/angularjs";
import {applyChange,
		initial,
		labels,
		restoreFocus,
		runAction,
		toolboxModel,
		type Action,
		type Board} from "../../shared/src/advanced";
import type {Card,
			 Lane} from "../../shared/src/simple";


function
AdvancedController($scope: IScope)
{
	const model = toolboxModel((): Board => vm.board);
	const vm = {
		version: angular.version.full,
		board: initial,
		labels,
		reset() {vm.board = initial;},
		act(button: HTMLButtonElement,
			list: Lane,
			index: number,
			action: Action)
		{
			vm.board = runAction(vm.board,
								 model,
								 list,
								 index,
								 action);
			if (action !== "Copy") restoreFocus(button);
		},
		controller: createDndController<Lane, Card>(
			$scope,
			{
				model,
				getSnapshot: (): readonly Lane[] => vm.board.lists,
				onCommit: change => {
					vm.board = applyChange(vm.board,
										   change);
				},
				onEnd: (_, outcome) => {
					if (outcome.status !== "committed") vm.board = {...vm.board,
																	status: "No changes made."};
				}
			}
		)
	};

	return vm;
}


const app = angular.module("advanced",
						   [registerDnd(angular)]);
app.controller("AdvancedController",
			   ["$scope",
				AdvancedController]);
angular.bootstrap(document.querySelector("main")!,
				  [app.name],
				  {strictDi: true});
