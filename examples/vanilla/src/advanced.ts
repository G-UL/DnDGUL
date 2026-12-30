import {attachDnd} from "@dndgul/vanilla";
import {applyChange,
		initial,
		runAction,
		toolboxModel,
		type Action,
		type Board} from "../../shared/src/advanced";


let board = initial;
const model = toolboxModel(() => board);
const status = document.getElementById("status")!;
const moves = document.getElementById("moves")!;


function
render()
{
	status.textContent = board.status;
	moves.textContent = board.changes === 1 ?
						"1 change" :
						`${board.changes} changes`;

	return board.lists.map(
		list => {
			const element = document.getElementById(list.id)!;
			const items = list.items.map(
				(card, index) => {
					const row = document.createElement("li");
					row.dataset.item = card.id;


					function
					label(name: string,
						  text: string)
					{
						const span = document.createElement("span");
						span.className = name;
						span.textContent = text;
						row.append(span);
					}


					function
					button(action: Action,
						   disabled = false)
					{
						const control = document.createElement("button");
						control.type = "button";
						control.textContent = action;
						control.disabled = disabled;
						control.setAttribute("aria-label",
											 `${action} ${card.id}`);
						control.addEventListener(
							"click",
							() => {
								update(runAction(board,
												 model,
												 list,
												 index,
												 action));
								const current = element.querySelector(`[data-item="${card.id}"]`);
								const next = current?.querySelector<HTMLButtonElement>(`[aria-label="${action} ${card.id}"]:enabled`) ??
											 current?.querySelector<HTMLButtonElement>("button:enabled");
								next?.focus();
							}
						);
						row.append(control);
					}


					label("grip",
						  "");
					label("id",
						  card.id);
					label("title",
						  card.title);
					if (list.id === "B")
					{
						button("Up",
							   index === 0);
						button("Down",
							   index === list.items.length - 1);
					}

					button("Copy");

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
update(next: Board)
{
	board = next;
	adapter.update(render());
}


const adapter = attachDnd({
	lists: render(),
	model,
	getSnapshot: () => board.lists,
	onCommit: change => update(applyChange(board,
										   change)),
	onEnd: (_, outcome) => {
		if (outcome.status !== "committed") status.textContent = "No changes made.";
	}
});
document.getElementById("reset")!.addEventListener("click",
												   () => update(initial));
window.addEventListener(
	"pagehide",
	event => {
		if (!event.persisted) adapter.dispose();
	}
);
