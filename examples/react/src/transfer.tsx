import {planDrop,
		type DropIntent} from "@dndgul/core";
import {useDnd} from "@dndgul/react";
import {useLayoutEffect,
		useRef,
		useState} from "react";
import {initialLists,
		simpleModel,
		type Card,
		type Lane} from "../../shared/src/simple";
import {Heading} from "./heading";


const labels = {A: "Available",
				B: "Selected"};


export function TransferLists()
{
	const [lists, setLists] = useState(initialLists);
	const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
	const [moves, setMoves] = useState(0);
	const [status, setStatus] = useState("Ready to transfer");
	const available = lists.find(list => list.id === "A")!;
	const selected = lists.find(list => list.id === "B")!;
	// Filter in list order, even when cards were checked in a different order.
	const toAdd = available.items.filter(card => checked.has(card.id));
	const toRemove = selected.items.filter(card => checked.has(card.id));
	const board = useRef<HTMLDivElement>(null);
	const focus = useRef<string | null>(null);


	useLayoutEffect(
		() => {
			if (!focus.current) return ;

			board.current?.querySelector<HTMLElement>(focus.current)?.focus();
			focus.current = null;
		},
		[lists]
	);


	function
	toggle(id: string)
	{
		setChecked(
			previous => {
				const next = new Set(previous);
				if (next.has(id)) next.delete(id);
				else next.add(id);

				return next;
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
			setStatus("Order unchanged.");
			return ;
		}

		const target = next.find(list => list.id === intent.targetListId)!;
		const count = intent.itemIds.length;
		const subject = count === 1 ?
						intent.itemIds[0] :
						`${count} cards`;
		if (intent.sourceListId !== intent.targetListId)
		{
			setChecked(
				previous => {
					const remaining = new Set(previous);
					for (const id of intent.itemIds) remaining.delete(String(id));

					return remaining;
				}
			);
		}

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
			 cards: readonly Card[],
			 mode: "all" |
				   "checked" |
				   "single")
	{
		const first = cards[0];
		if (!first) return ;

		// Plan the entire batch against one snapshot before updating either list.
		const intent: DropIntent = {sourceListId: source.id,
									itemIds: cards.map(card => card.id),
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

		const control = mode === "single" ?
						"button" :
						"input";
		focus.current = mode === "all" ?
						`[data-source="${target.id}"]` :
						`[data-item="${CSS.escape(first.id)}"] ${control}`;
		commit({intent,
				next: result.next});
	}


	function
	reset()
	{
		setLists(initialLists);
		setChecked(new Set());
		setMoves(0);
		setStatus("Original order restored.");
	}


	function
	column(source: Lane,
		   target: Lane)
	{
		const action = source.id === "A" ?
					   "Add" :
					   "Remove";

		return (
			<section>
				<h2 id={`title-${source.id}`}>
					{labels[source.id]} <span>{source.items.length}</span>
				</h2>

				<ul aria-labelledby={`title-${source.id}`}
					id={source.id}
					ref={dnd.listRef(source.id)}>
					{
						source.items.map(
							card => (
								<li data-item={card.id}
									key={card.id}
									ref={dnd.itemRef(source.id,
													 card.id)}>
									<label>
										<span aria-hidden="true"
											  className="grip" />
										<input checked={checked.has(card.id)}
											   onChange={() => toggle(card.id)}
											   type="checkbox" />
										<span className="id">{card.id}</span>
										<span className="title">{card.title}</span>
									</label>

									<button aria-label={`${action} ${card.title}`}
											className="transfer"
											onClick={() => transfer(source,
																	target,
																	[card],
																	"single")}
											title={action}
											type="button">
										<svg aria-hidden="true"
											 viewBox="0 0 24 24">
											<path d="M4 12h16m-7-7 7 7-7 7" />
										</svg>
									</button>
								</li>
							)
						)
					}
				</ul>
			</section>
		);
	}


	return (
		<>
			<Heading current="transfer"
					 reset={reset} />

			<p>Click cards to check them, then choose Add or Remove. Drag a card or use its arrow to move it individually.</p>

			<div className="board"
				 ref={board}>
				{column(available,
						selected)}

				<div className="bulk">
					<button data-source="A"
							disabled={!available.items.length}
							onClick={() => transfer(available,
													selected,
													available.items,
													"all")}
							type="button">
						Add All
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m5 6 6 6-6 6m8-12 6 6-6 6" />
						</svg>
					</button>

					<button disabled={!toAdd.length}
							onClick={() => transfer(available, selected, toAdd, "checked")}
							type="button">
						Add ({toAdd.length})
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m9 6 6 6-6 6" />
						</svg>
					</button>

					<button disabled={!toRemove.length}
							onClick={() => transfer(selected,
													available,
													toRemove,
													"checked")}
							type="button">
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m15 6-6 6 6 6" />
						</svg>
						Remove ({toRemove.length})
					</button>

					<button data-source="B"
							disabled={!selected.items.length}
							onClick={() => transfer(selected,
													available,
													selected.items,
													"all")}
							type="button">
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m19 6-6 6 6 6m-8-12-6 6 6 6" />
						</svg>
						Remove All
					</button>
				</div>

				{column(selected,
						available)}
			</div>

			<footer>
				<span role="status">{status}</span>

				<span id="moves">
					{moves === 1 ?
					 "1 move" :
					 `${moves} moves`}
				</span>
			</footer>
		</>
	);
}
