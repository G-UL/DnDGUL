import type {IAngularStatic,
			 IScope} from "angular";
import {createDndController,
		registerDnd} from "../../packages/angularjs/src/index";


type Card = {readonly key: number,
			 readonly title: string};
type Lane = {readonly name: string,
			 readonly cards: readonly Card[]};


declare const angular: IAngularStatic;
declare const scope: IScope;
const dependency: "dndgul" = registerDnd(angular);
angular.module("board",
			   [dependency]);
let lists: readonly Lane[] = [];
const options = {
	model: {
		getListId: (lane: Lane) => lane.name,
		getItems: (lane: Lane) => lane.cards,
		getItemId: (card: Card) => card.key,
		withItems: (lane: Lane, cards: readonly Card[]) => ({...lane,
															 cards})
	},
	getSnapshot: () => lists
};
const controller = createDndController(scope,
									   {...options,
										onCommit: ({next}) => {
											lists = next;
											// @ts-expect-error The next snapshot is read-only.
											next.pop();
										}});
controller.dispose();

// @ts-expect-error A board must accept committed changes.
createDndController(scope, options);
// @ts-expect-error A board scope must provide the destroy listener.
createDndController({$evalAsync: scope.$evalAsync},
					{...options,
					 onCommit: () => {}});
