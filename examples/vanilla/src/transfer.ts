import type {DropIntent} from "@g-ul/dnd-core";
import {attachDnd} from "@g-ul/dnd-vanilla";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "../../shared/src/simple";
import {checkedCards,
		dragMessage,
		dragSelection,
		emptySearch,
		filterLists,
		matches,
		planTransfer,
		resolveTransferDrop,
		transferMessage} from "../../shared/src/transfer";


const template = document.querySelector<HTMLTemplateElement>("#card")!;
const status = document.getElementById("status")!;
const counter = document.getElementById("moves")!;
const checked = new Set<string>();
const dragging = new Set<HTMLElement>();
const search = {...emptySearch};
let lists = initialLists;
let visible = lists;
let moves = 0;


function
searchInput(id: Lane["id"])
{
	return document.querySelector<HTMLInputElement>(`#search-${id}`)!;
}


function
bulkButton(id: Lane["id"])
{
	return document.querySelector<HTMLButtonElement>(`[data-source="${id}"]`)!;
}


function
checkedButton(id: Lane["id"])
{
	return document.querySelector<HTMLButtonElement>(`[data-checked="${id}"]`)!;
}


function
updateSelection(list: Lane)
{
	const button = checkedButton(list.id);
	const count = checkedCards(list,
							   checked).length;
	const action = list.id === "A" ?
				   "Add" :
				   "Remove";
	button.disabled = !count;
	button.querySelector("span")!.textContent = `${action} (${count})`;
}


function
transfer(source: Lane,
		 cards: readonly Card[],
		 mode: "all" |
			   "checked" |
			   "single")
{
	const first = cards[0];
	if (!first) return ;

	const target = source.id === "A" ?
				   "B" :
				   "A";
	const result = planTransfer(lists,
								source.id,
								target,
								cards);
	if (!result)
	{
		status.textContent = "Move rejected.";

		return ;
	}

	commit(result);
	if (!matches(first, search[target]))
	{
		searchInput(target).focus();

		return ;
	}

	if (mode === "all")
	{
		bulkButton(target).focus();

		return ;
	}

	const control = mode === "single" ?
					"button" :
					"input";
	document.querySelector<HTMLElement>(`[data-item="${CSS.escape(first.id)}"] ${control}`)?.focus();
}


function
render()
{
	visible = filterLists(lists,
						  search);

	return visible.map(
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
					const input = row.querySelector("input")!;
					input.checked = checked.has(card.id);
					input.addEventListener(
						"change",
						() => {
							if (input.checked) checked.add(card.id);
							else checked.delete(card.id);

							updateSelection(list);
						}
					);

					const button = row.querySelector("button")!;
					button.title = action;
					button.setAttribute("aria-label",
										`${action} ${card.title}`);
					button.addEventListener("click",
											() => transfer(list,
														   [card],
														   "single"));

					return {element: row,
							itemId: card.id};
				}
			);

			element.replaceChildren(...items.map(item => item.element));
			const filtered = !!search[list.id].trim();
			const total = lists.find(source => source.id === list.id)!.items.length;
			element.classList.toggle("filtered",
									 filtered);
			document.getElementById(`count-${list.id}`)!.textContent = filtered ?
																	 `${items.length} of ${total}` :
																	 String(total);
			const bulk = bulkButton(list.id);
			bulk.disabled = !items.length;
			bulk.querySelector("span")!.textContent = filtered ?
													  `${action} All Matches (${items.length})` :
													  `${action} All`;
			updateSelection(list);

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

	if (intent.sourceListId !== intent.targetListId)
	{
		for (const id of intent.itemIds) checked.delete(String(id));
	}

	lists = next;
	adapter.update(render());
	const target = lists.find(list => list.id === intent.targetListId)!;
	status.textContent = transferMessage(intent,
										 target,
										 search[target.id]);
	moves++;
	counter.textContent = moves === 1 ?
						  "1 move" :
						  `${moves} moves`;
}


const adapter = attachDnd({
	lists: render(),
	model: simpleModel,
	getSnapshot: () => visible,
	getSelection: (listId, itemId) => dragSelection(visible,
												   checked,
												   listId,
												   itemId),
	onCommit: drop => {
		const result = resolveTransferDrop(lists,
										   visible,
										   drop);
		if (result) commit(result);
		else status.textContent = "Move rejected.";
	},
	onStart: ({itemIds}) => {
		// Mark the existing rows without replacing the native drag source.
		const group = new Set(itemIds);
		for (const row of document.querySelectorAll<HTMLElement>(".board [data-item]"))
		{
			if (!group.has(row.dataset.item!)) continue;

			row.dataset.dragging = "true";
			dragging.add(row);
		}

		status.textContent = dragMessage(itemIds);
	},
	onEnd: (_, outcome) => {
		for (const row of dragging) delete row.dataset.dragging;
		dragging.clear();

		if (outcome.status === "cancelled") status.textContent = "Move cancelled.";
		if (outcome.status === "rejected") status.textContent = "Move rejected.";
	}
});


for (const {id} of initialLists)
{
	const input = searchInput(id);
	input.addEventListener(
		"input",
		() => {
			search[id] = input.value;
			adapter.update(render());
		}
	);
	bulkButton(id).addEventListener(
		"click",
		() => {
			const source = visible.find(list => list.id === id)!;
			transfer(source,
					 source.items,
					 "all");
		}
	);
	checkedButton(id).addEventListener(
		"click",
		() => {
			const source = visible.find(list => list.id === id)!;
			transfer(source,
					 checkedCards(source,
								  checked),
					 "checked");
		}
	);
}

document.getElementById("reset")!.addEventListener(
	"click",
	() => {
		for (const {id} of initialLists)
		{
			search[id] = "";
			searchInput(id).value = "";
		}

		checked.clear();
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
