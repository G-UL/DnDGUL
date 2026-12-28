import {planDrop,
		type DropIntent} from "@dndgul/core";
import {useDnd} from "@dndgul/react";
import {useLayoutEffect,
		useRef,
		useState} from "react";
import {initialLists,
		simpleModel,
		type Lane} from "../../shared/src/simple";
import {Heading} from "./heading";


const labels = {A: "Available",
				B: "Selected"};


export function TransferLists()
{
	const [lists, setLists] = useState(initialLists);
	const [moves, setMoves] = useState(0);
	const [status, setStatus] = useState("Ready to transfer");
	const available = lists.find(list => list.id === "A")!;
	const selected = lists.find(list => list.id === "B")!;
	const board = useRef<HTMLDivElement>(null);
	const focus = useRef<string | null>(null);


	useLayoutEffect(
		() => {
			if (!focus.current) return ;

			board.current?.querySelector<HTMLButtonElement>(focus.current)?.focus();
			focus.current = null;
		},
		[lists]
	);


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Lane[]})
	{
		if (next === lists)
		{
			setStatus("Order unchanged.");
			return ;
		}

		const target = next.find(list => list.id === intent.targetListId)!;
		const count = intent.itemIds.length;
		const subject = count === 1 ?
						intent.itemIds[0] :
						`${count} cards`;
		setLists(next);
		setMoves(previous => previous + 1);
		setStatus(`Moved ${subject} to ${labels[target.id]}.`);
	}


	const dnd = useDnd({
		value: lists,
		model: simpleModel,
		onCommit: commit,
		onStart: ({itemIds}) => {
			setStatus(`Dragging ${itemIds[0]}. Press Escape to cancel.`);
		},
		onEnd: (_, outcome) => {
			if (outcome.status === "cancelled") setStatus("Move cancelled.");
			if (outcome.status === "rejected") setStatus("Move rejected.");
		}
	});


	function
	transfer(source: Lane,
			 target: Lane,
			 id?: string)
	{
		const itemIds = id === undefined ?
						source.items.map(card => card.id) :
						[id];
		if (!itemIds.length) return ;

		// Plan the entire batch against one snapshot before updating either list.
		const intent: DropIntent = {sourceListId: source.id,
									itemIds,
									targetListId: target.id,
									slot: target.items.length,
									effect: "move"};
		const result = planDrop(lists,
								intent,
								simpleModel);
		if (!result.ok)
		{
			setStatus("Move rejected.");
			return ;
		}

		focus.current = id === undefined ?
						`[data-source="${target.id}"]` :
						`[data-item="${CSS.escape(id)}"] button`;
		commit({intent,
				next: result.next});
	}


	function
	reset()
	{
		setLists(initialLists);
		setMoves(0);
		setStatus("Original order restored.");
	}


	function
	column(source: Lane, target: Lane)
	{
		const action = source.id === "A" ? "Add" : "Remove";

		return (
			<section>
				<h2 id={`title-${source.id}`}>
					{labels[source.id]} <span>{source.items.length}</span>
				</h2>

				<ul aria-labelledby={`title-${source.id}`}
					id={source.id}
					ref={dnd.listRef(source.id)}>
					{source.items.map(
						card => (
							<li data-item={card.id}
								key={card.id}
								ref={dnd.itemRef(source.id,
												 card.id)}>
								<span aria-hidden="true"
									  className="grip" />
								<span className="id">{card.id}</span>
								<span className="title">{card.title}</span>
								<button aria-label={`${action} ${card.title}`}
										className="transfer"
										onClick={() => transfer(source, target, card.id)}
										title={action}
										type="button">
									<svg aria-hidden="true"
										 viewBox="0 0 24 24">
										<path d="M4 12h16m-7-7 7 7-7 7" />
									</svg>
								</button>
							</li>
						)
					)}
				</ul>
			</section>
		);
	}


	return (
		<>
			<Heading current="transfer"
					 reset={reset} />

			<p>Drag a card or use its arrow to move it. Remove All returns every selected card to Available.</p>

			<div className="board"
				 ref={board}>
				{column(available, selected)}

				<div className="bulk">
					<button data-source="A"
							disabled={!available.items.length}
							onClick={() => transfer(available, selected)}
							type="button">
						Add All
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m5 6 6 6-6 6m8-12 6 6-6 6" />
						</svg>
					</button>

					<button data-source="B"
							disabled={!selected.items.length}
							onClick={() => transfer(selected, available)}
							type="button">
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m19 6-6 6 6 6m-8-12-6 6 6 6" />
						</svg>
						Remove All
					</button>
				</div>

				{column(selected, available)}
			</div>

			<footer>
				<span role="status">{status}</span>
				<span id="moves">{moves === 1 ? "1 move" : `${moves} moves`}</span>
			</footer>
		</>
	);
}
