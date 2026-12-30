import {useState} from "react";
import {useDnd} from "@dndgul/react";
import {applyChange,
		initial,
		labels,
		restoreFocus,
		runAction,
		toolboxModel,
		type Action} from "../../shared/src/advanced";
import type {Card,
			 Lane} from "../../shared/src/simple";
import {Heading} from "./heading";


export function AdvancedLists()
{
	const [board, setBoard] = useState(initial);
	const model = toolboxModel(() => board);
	const dnd = useDnd({
		value: board.lists,
		model,
		onCommit: change => setBoard(applyChange(board,
												 change)),
		onEnd: (_, outcome) => {
			if (outcome.status !== "committed") setBoard({...board,
														 status: "No changes made."});
		}
	});


	function
	row(list: Lane,
		card: Card,
		index: number)
	{
		function
		button(action: Action,
			   disabled = false)
		{
			return (
				<button aria-label={`${action} ${card.id}`}
						disabled={disabled}
						onClick={event => {
							setBoard(runAction(board,
											   model,
											   list,
											   index,
											   action));
							if (action !== "Copy") restoreFocus(event.currentTarget);
						}}
						type="button">
					{action}
				</button>
			);
		}


		return (
			<li data-item={card.id}
				key={card.id}
				ref={dnd.itemRef(list.id,
								 card.id)}>
				<span aria-hidden="true"
					  className="grip" />
				<span className="id">{card.id}</span>
				<span className="title">{card.title}</span>
				{list.id === "B" &&
				 <>
					{button("Up", index === 0)}
					{button("Down", index === list.items.length - 1)}
				 </>}
				{button("Copy")}
			</li>
		);
	}


	return (
		<>
			<Heading current="advanced"
					 reset={() => setBoard(initial)} />

			<p>Drag a template into the layout or press Copy. Drag blocks to reorder them. Hold Alt (Option on Mac) while dragging a block to copy it.</p>

			<div className="board toolbox">
				{
					board.lists.map(
						list => (
							<section key={list.id}>
								<h2 id={`title-${list.id}`}>
									{labels[list.id]} <span>{list.items.length}</span>
								</h2>

								<ul aria-labelledby={`title-${list.id}`}
									id={list.id}
									ref={dnd.listRef(list.id)}>
									{list.items.map((card, index) => row(list,
																		 card,
																		 index))}
								</ul>
							</section>
						)
					)
				}
			</div>

			<footer>
				<span role="status">{board.status}</span>
				<span id="moves">{board.changes} {board.changes === 1 ? "change" : "changes"}</span>
			</footer>
		</>
	);
}
