import {planDrop,
		type DropIntent} from "@g-ul/dnd-core";
import {attachDnd,
		type ListBinding} from "@g-ul/dnd-vanilla";
import {initialTree,
		nestedModel,
		renameItem,
		type Column,
		type Entry} from "../../shared/src/nested";


const editor = document.querySelector<HTMLFormElement>("#editor")!;
const number = document.querySelector<HTMLInputElement>("#number")!;
const destination = document.querySelector<HTMLSelectElement>("#destination")!;
const position = document.querySelector<HTMLSelectElement>("#position")!;
const selected = document.getElementById("selected")!;
const status = document.getElementById("status")!;
const counter = document.getElementById("moves")!;
const columns = new Map<string, Column>();
const entries = new Map<string, {entry: Entry,
								 source: string,
								 button: HTMLButtonElement}>();
let tree = initialTree;
let selection = "item-13";
let moves = 0;


function
positions()
{
	const target = columns.get(destination.value)!;
	position.replaceChildren(new Option("At end",
										String(target.items.length)));
	target.items.forEach(
		(entry, index) => {
			if (entry.id !== selection) position.add(new Option(`Before ${entry.label}`,
																String(index)));
		}
	);
}


function
select(id: string)
{
	entries.get(selection)?.button.setAttribute("aria-pressed",
												"false");
	selection = id;
	const {entry, source, button} = entries.get(id)!;
	button.setAttribute("aria-pressed",
						"true");
	selected.textContent = entry.label;
	number.disabled = !!entry.columns;
	number.value = entry.columns ?
				   "" :
				   entry.label.slice("Item ".length);

	destination.replaceChildren();
	for (const column of columns.values())
	{
		// A container cannot move into any of its own columns.
		if (button.parentElement!.contains(document.getElementById(column.id))) continue;

		destination.add(new Option(column.label,
								   column.id));
	}

	destination.value = source;
	positions();
}


function
render()
{
	columns.clear();
	entries.clear();
	const bindings: ListBinding[] = [];


	function
	bind(column: Column,
		 element: HTMLElement)
	{
		columns.set(column.id,
					column);
		element.id = column.id;
		element.setAttribute("aria-label",
							 column.label);
		const items = column.items.map(
			entry => {
				const row = document.createElement("li");
				const button = document.createElement("button");
				button.type = "button";
				button.textContent = entry.label;
				button.setAttribute("aria-pressed",
									"false");
				button.addEventListener("click",
										() => select(entry.id));
				row.dataset.item = entry.id;
				row.append(button);
				entries.set(entry.id,
							{entry,
							 source: column.id,
							 button});
				if (entry.columns)
				{
					row.className = "container";
					const group = document.createElement("div");
					group.className = "columns";
					for (const child of entry.columns)
					{
						const list = document.createElement("ul");
						bind(child,
							 list);
						group.append(list);
					}

					row.append(group);
				}

				return {element: row,
						itemId: entry.id};
			}
		);
		element.replaceChildren(...items.map(item => item.element));
		bindings.push({element,
					   listId: column.id,
					   items});
	}

	for (const list of tree) bind(list,
								  document.getElementById(list.id)!);
	select(selection);

	return bindings;
}


function
commit({intent, next}: {intent: DropIntent, next: readonly Column[]})
{
	if (tree === next)
	{
		status.textContent = "Order unchanged.";

		return ;
	}

	const id = String(intent.itemIds[0]);
	const focus = document.activeElement === entries.get(id)?.button;
	tree = next;
	adapter.update(render());
	const {entry, source, button} = entries.get(id)!;
	status.textContent = `Moved ${entry.label} to ${columns.get(source)!.label}.`;
	moves++;
	counter.textContent = moves === 1 ?
						  "1 move" :
						  `${moves} moves`;
	if (focus) button.focus();
}


const adapter = attachDnd({
	lists: render(),
	model: nestedModel,
	getSnapshot: () => tree,
	onCommit: commit,
	onStart: ({itemIds}) => {
		const id = String(itemIds[0]);
		select(id);
		status.textContent = `Dragging ${entries.get(id)!.entry.label}. Press Escape to cancel.`;
	},
	onEnd: (session, outcome) => {
		if (outcome.status === "cancelled") status.textContent = "Move cancelled.";
		if (outcome.status === "rejected") status.textContent = "Move rejected.";
	}
});


// Number edits apply immediately. Enter must not also submit a move.
number.addEventListener(
	"keydown",
	event => {
		if (event.key === "Enter") event.preventDefault();
	}
);
number.addEventListener(
	"input",
	() => {
		if (number.disabled ||
			!number.validity.valid) return ;

		tree = renameItem(tree,
						  selection,
						  `Item ${number.valueAsNumber}`);
		adapter.update(render());
		status.textContent = `Updated ${selected.textContent}.`;
	}
);
destination.addEventListener("change",
							 positions);
editor.addEventListener(
	"submit",
	event => {
		event.preventDefault();
		const intent: DropIntent = {sourceListId: entries.get(selection)!.source,
									itemIds: [selection],
									targetListId: destination.value,
									slot: Number(position.value),
									effect: "move"};
		const result = planDrop(tree,
								intent,
								nestedModel);
		if (result.ok) commit({intent,
							   next: result.next});
		else status.textContent = "Move rejected.";
	}
);
document.getElementById("reset")!.addEventListener(
	"click",
	() => {
		tree = initialTree;
		selection = "item-13";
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
