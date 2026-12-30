import {planDrop,
		type DropIntent} from "@dndgul/core";
import {attachDnd} from "@dndgul/vanilla";
import type {Lane} from "../../shared/src/simple";
import {canTransfer,
		listDemo} from "../../shared/src/types";


const typed = document.body.dataset.demo === "types";
const {initialLists, model} = listDemo(typed);
const template = document.querySelector<HTMLTemplateElement>("#card")!;
const status = document.getElementById("status")!;
const counter = document.getElementById("moves")!;
let lists = initialLists;
let moves = 0;


function
render()
{
	return lists.map(
		list => {
			const element = document.getElementById(list.id)!;
			const other = lists.find(candidate => candidate.id !== list.id)!;
			const items = list.items.map(
				(card, index) => {
					const row = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
					row.dataset.item = card.id;
					row.querySelector(".id")!.textContent = card.id;
					if (typed)
					{
						row.classList.toggle("locked",
											 !!card.locked);
						row.querySelector("small")!.textContent = card.locked ?
																  `${card.type} · Locked` :
																  card.type!;
						row.querySelector(".title span")!.textContent = card.title;
					}
					else row.querySelector(".title")!.textContent = card.title;

					function
					action(name: string,
						   label: string,
						   target: Lane,
						   slot: number,
						   disabled = false)
					{
						const button = row.querySelector<HTMLButtonElement>(`.${name}`)!;
						button.title = `Move ${card.id} ${label}`;
						button.setAttribute("aria-label",
											button.title);
						button.disabled = disabled ||
										  !!card.locked;
						button.addEventListener(
							"click",
							() => {
								const intent: DropIntent = {sourceListId: list.id,
															itemIds: [card.id],
															targetListId: target.id,
															slot,
															effect: "move"};
								const result = planDrop(lists,
														intent,
														model);
								if (result.ok) commit({intent,
													   next: result.next});
							}
						);
					}


					action("up",
						   "up",
						   list,
						   index - 1,
						   index === 0);
					// Slots refer to the original list, before removing the moving item.
					action("down",
						   "down",
						   list,
						   index + 2,
						   index === list.items.length - 1);
					action("transfer",
						   `to List ${other.id}`,
						   other,
						   other.items.length,
						   typed &&
						   !canTransfer(card,
										other));

					return {element: row,
							itemId: card.id};
				}
			);

			element.replaceChildren(...items.map(item => item.element));
			document.getElementById(`count-${list.id}`)!.textContent = String(items.length);

			return {element,
					listId: list.id,
					items};
		}
	);
}


function
commit({intent, next}: {intent: DropIntent, next: readonly Lane[]})
{
	if (next === lists)
	{
		status.textContent = "Order unchanged";
		return ;
	}

	const id = intent.itemIds[0];
	const focused = document.activeElement;
	const action = focused instanceof HTMLButtonElement &&
				   focused.closest("li")?.dataset.item === id ?
				   focused.className :
				   "transfer";
	lists = next;
	adapter.update(render());
	const target = lists.find(list => list.id === intent.targetListId)!;
	const position = target.items.findIndex(item => item.id === id) + 1;
	status.textContent = `Moved ${id} to List ${target.id}, position ${position}.`;
	moves++;
	counter.textContent = moves === 1 ?
						  "1 move" :
						  `${moves} moves`;
	const row = document.querySelector(`[data-item="${id}"]`)!;
	const button = row.querySelector<HTMLButtonElement>(`.${action}:enabled`) ??
				   row.querySelector<HTMLButtonElement>(".transfer:enabled") ??
				   row.querySelector<HTMLButtonElement>("button:enabled");
	button?.focus({preventScroll: !(focused instanceof HTMLButtonElement)});
}


const adapter = attachDnd({
	lists: render(),
	model,
	getSnapshot: () => lists,
	onCommit: commit,
	onStart: ({itemIds}) => {
		status.textContent = `Dragging ${itemIds[0]}. Press Escape to cancel.`;
	},
	onEnd: (session, outcome) => {
		if (outcome.status === "cancelled") status.textContent = "Move cancelled.";
		if (outcome.status === "rejected") status.textContent = "Move rejected.";
	}
});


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
