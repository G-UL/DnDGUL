import angular,
	   {type IScope} from "angular";
import {useState} from "react";
import {createRoot} from "react-dom/client";
import {createDndController,
		registerDnd} from "../../packages/angularjs/src/index";
import {useDnd} from "../../packages/react/src/index";
import {attachDnd} from "../../packages/vanilla/src/index";


type Lane = {id: string,
			 items: readonly number[]};


const initial: readonly Lane[] = [{id: "A",
								   items: [4,
										   5,
										   6]},
								  {id: "B",
								   items: []}];
const board = document.querySelector("main")!;
const model = {
	...board.hasAttribute("data-restricted") &&
	{rules: {
		getItemType: (item: number) => item === 4 ?
									   "Task" :
									   "Note",
		target: (lane: Lane) => lane.id === "B" ?
								{allowedTypes: ["task"]} :
								{}
	}},
	getListId: (lane: Lane) => lane.id,
	getItems: (lane: Lane) => lane.items,
	getItemId: (item: number) => item,
	withItems: (lane: Lane, items: readonly number[]) => ({...lane,
														   items})
};
const commits = document.querySelector("output")!;
const controls = board.dataset.controls;
const selectors = {
	...controls &&
	{noDrag: ".editor, input"},
	...controls === "handle" &&
	{handle: ".grip"}
};
const fields = `
	<span class="editor">
		<input value="Edit me">
		<span class="grip"><b>Drag</b></span>
	</span>`;


// Count callback invocations independently of framework rendering.
function
record()
{
	commits.value = String(Number(commits.value) + 1);
}


function
vanilla()
{
	let lists = initial;


	function
	render()
	{
		const bindings = lists.map(
			lane => {
				const element = document.createElement("ul");
				element.id = lane.id;
				const items = lane.items.map(
					itemId => {
						const row = document.createElement("li");
						if (controls) row.innerHTML = fields;

						row.append(String(itemId));
						element.append(row);

						return {element: row,
								itemId};
					}
				);

				return {element,
						listId: lane.id,
						orientation: "horizontal" as const,
						items};
			}
		);
		board.replaceChildren(...bindings.map(binding => binding.element));

		return bindings;
	}


	const adapter = attachDnd<Lane, number>({
		...selectors,
		model,
		lists: render(),
		getSnapshot: () => lists,
		onCommit: ({next}) => {
			record();
			lists = next;
			adapter.update(render());
		}
	});
}


function
ReactBoard()
{
	const [value, setValue] = useState(initial);
	const dnd = useDnd<Lane, number>({
		...selectors,
		model,
		value,
		onCommit: ({next}) => {
			record();
			setValue(next);
		}
	});

	return value.map(
		lane => (
			<ul id={lane.id}
				key={lane.id}
				ref={dnd.listRef(lane.id,
								 "horizontal")}>
				{lane.items.map(
					id => (
						<li key={id}
							ref={dnd.itemRef(lane.id,
											 id)}>
							{
								controls &&
								(
									<span className="editor">
										<input defaultValue="Edit me" />
										<span className="grip"><b>Drag</b></span>
									</span>
								)
							}
							{id}
						</li>
					)
				)}
			</ul>
		)
	);
}


function
AngularBoard($scope: IScope)
{
	const vm = {
		lists: initial,
		controller: createDndController<Lane, number>(
			$scope,
			{
				...selectors,
				model,
				getSnapshot: (): readonly Lane[] => vm.lists,
				onCommit: ({next}) => {
					record();
					vm.lists = next;
				}
			}
		)
	};

	return vm;
}


if (board.dataset.adapter === "vanilla") vanilla();
else if (board.dataset.adapter === "react") createRoot(board).render(<ReactBoard />);
else
{
	board.innerHTML = `
		<div ng-controller="AngularBoard as vm">
			<ul id="{{lane.id}}" ng-repeat="lane in vm.lists track by lane.id"
				dnd-controller="vm.controller" dnd-list="lane.id" dnd-orientation="'horizontal'">
				<li ng-repeat="item in lane.items track by item"
					dnd-controller="vm.controller" dnd-list-id="lane.id" dnd-draggable="item">
					${controls ? fields : ""}{{item}}
				</li>
			</ul>
		</div>`;
	const app = angular.module("horizontal",
							   [registerDnd(angular)]);
	app.controller("AngularBoard",
				   ["$scope",
					AngularBoard]);
	angular.bootstrap(board,
					  [app.name],
					  {strictDi: true});
}
