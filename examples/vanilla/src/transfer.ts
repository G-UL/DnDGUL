import type {DropIntent} from "@dndgul/core";
import {attachDnd} from "@dndgul/vanilla";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "../../shared/src/simple";
import {labels,
		planTransfer} from "../../shared/src/transfer";


const template = document.querySelector<HTMLTemplateElement>("#card")!;
const status = document.getElementById("status")!;
const counter = document.getElementById("moves")!;
let lists = initialLists;
let moves = 0;


function
bulkButton(id: Lane["id"])
{
	return document.querySelector<HTMLButtonElement>(`[data-source="${id}"]`)!;
}


function
transfer(source: Lane,
		 card?: Card)
{
	const target = source.id === "A" ?
				   "B" :
				   "A";
	const result = planTransfer(lists,
								source.id,
								target,
								card ?
								[card] :
								source.items);
	if (!result)
	{
		status.textContent = "Move rejected.";
		return ;
	}

	commit(result);
	if (card) document.querySelector<HTMLButtonElement>(`[data-item="${CSS.escape(card.id)}"] button`)?.focus();
	else bulkButton(target).focus();
}


function
render()
{
	return lists.map(
		list => {
			const element = document.getElementById(list.id)!;
			const action = list.id === "A" ?
						   "Add" :
						   "Remove";
			const items = list.items.map(
				card => {
					const row = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
					row.dataset.item = card.id;
					row.querySelector(".id")!.textContent = card.id;
					row.querySelector(".title")!.textContent = card.title;
					const button = row.querySelector("button")!;
					button.title = action;
					button.setAttribute("aria-label",
										`${action} ${card.title}`);
					button.addEventListener("click",
											() => transfer(list,
														   card));

					return {element: row,
							itemId: card.id};
				}
			);

			element.replaceChildren(...items.map(item => item.element));
			document.getElementById(`count-${list.id}`)!.textContent = String(items.length);
			bulkButton(list.id).disabled = !items.length;

			return {element,
					listId: list.id,
					items};
		}
	);
}


function
commit({intent,
		next}: {intent: DropIntent,
				next: readonly Lane[]})
{
	if (next === lists)
	{
		status.textContent = "Order unchanged.";
		return ;
	}

	lists = next;
	adapter.update(render());
	const target = lists.find(list => list.id === intent.targetListId)!;
	const subject = intent.itemIds.length === 1 ?
					intent.itemIds[0] :
					`${intent.itemIds.length} cards`;
	status.textContent = `Moved ${subject} to ${labels[target.id]}.`;
	moves++;
	counter.textContent = moves === 1 ?
						  "1 move" :
						  `${moves} moves`;
}


const adapter = attachDnd({
	lists: render(),
	model: simpleModel,
	getSnapshot: () => lists,
	onCommit: commit,
	onStart: ({itemIds}) => {
		status.textContent = `Dragging ${itemIds[0]}. Press Escape to cancel.`;
	},
	onEnd: (_, outcome) => {
		if (outcome.status === "cancelled") status.textContent = "Move cancelled.";
		if (outcome.status === "rejected") status.textContent = "Move rejected.";
	}
});


for (const {id} of initialLists)
{
	bulkButton(id).addEventListener(
		"click",
		() => transfer(lists.find(list => list.id === id)!)
	);
}

document.getElementById("reset")!.addEventListener(
	"click",
	() => {
		lists = initialLists;
		adapter.update(render());
		moves = 0;
		counter.textContent = "0 moves";
		status.textContent = "Original order restored.";
	}
);
window.addEventListener(
	"pagehide",
	event => {
		if (!event.persisted) adapter.dispose();
	}
);
