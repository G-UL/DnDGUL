import {planDrop,
		type DropIntent,
		type Id} from "@dndgul/core";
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


const emptySearch = {A: "",
					 B: ""};


function
matches(card: Card,
		query: string)
{
	const text = query.trim().toLowerCase();

	return card.id.toLowerCase().includes(text) ||
		   card.title.toLowerCase().includes(text);
}


export function TransferLists()
{
	const [lists, setLists] = useState(initialLists);
	const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
	const [dragging, setDragging] = useState<ReadonlySet<Id>>(new Set());
	const [search, setSearch] = useState(emptySearch);
	const [moves, setMoves] = useState(0);
	const [status, setStatus] = useState("Ready to transfer");
	const visible = lists.map(
		list => search[list.id].trim() ?
				simpleModel.withItems(list,
									  list.items.filter(card => matches(card,
																		search[list.id]))) :
				list
	);
	const available = visible.find(list => list.id === "A")!;
	const selected = visible.find(list => list.id === "B")!;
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
		const moved = new Set(intent.itemIds);
		const hidden = search[target.id].trim() &&
					   target.items.some(card => moved.has(card.id) &&
												 !matches(card,
														  search[target.id]));
		const message = `Moved ${subject} to ${labels[target.id]}.`;
		setStatus(hidden ?
				  `${message} Some moved cards were hidden by the destination search.` :
				  message);
	}


	const dnd = useDnd({
		value: visible,
		model: simpleModel,
		getSelection: (listId, itemId) => {
			if (!checked.has(String(itemId))) return [itemId];

			const batch = listId === available.id ?
						  toAdd :
						  toRemove;

			return batch.map(card => card.id);
		},
		onCommit: ({intent, next}) => {
			// A no-op returns the visible snapshot, even with both searches empty.
			if (next === visible)
			{
				setStatus("Order unchanged.");
				return ;
			}

			if (!search.A.trim() &&
				!search.B.trim()) return commit({intent,
												 next});

			// Hit testing counts visible rows. Anchor the drop in the complete list.
			const target = lists.find(list => list.id === intent.targetListId)!;
			const rows = visible.find(list => list.id === target.id)!.items;
			const before = rows[intent.slot];
			const last = rows.at(-1);
			let slot = target.items.length;
			if (before) slot = target.items.indexOf(before);
			else if (last) slot = target.items.indexOf(last) + 1;

			const drop = {...intent, slot};
			const result = planDrop(lists,
									drop,
									simpleModel);
			if (result.ok) commit({intent: drop,
								   next: result.next});
			else setStatus("Move rejected.");
		},
		onStart: ({itemIds}) => {
			const subject = itemIds.length === 1 ?
							itemIds[0] :
							`${itemIds.length} cards`;
			setDragging(new Set(itemIds));
			setStatus(`Dragging ${subject}. Press Escape to cancel.`);
		},
		onEnd: (_, outcome) => {
			setDragging(new Set());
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
									slot: lists.find(list => list.id === target.id)!.items.length,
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
		if (!matches(first, search[target.id])) focus.current = `#search-${target.id}`;
		commit({intent,
				next: result.next});
	}


	function
	reset()
	{
		setLists(initialLists);
		setSearch(emptySearch);
		setChecked(new Set());
		setMoves(0);
		setStatus("Original order restored.");
	}


	function
	column(source: Lane,
		   target: Lane)
	{
		const total = lists.find(list => list.id === source.id)!.items.length;
		const query = search[source.id];
		const action = source.id === "A" ?
					   "Add" :
					   "Remove";

		return (
			<section>
				<h2 id={`title-${source.id}`}>
					{labels[source.id]}
					<span aria-live="polite">
						{query.trim() ?
						 `${source.items.length} of ${total}` :
						 total}
					</span>
				</h2>

				<input aria-label={`Search ${labels[source.id]}`}
					   id={`search-${source.id}`}
					   onChange={event => setSearch({...search,
													 [source.id]: event.target.value})}
					   placeholder="Search by ID or title"
					   type="search"
					   value={query} />

				<ul aria-labelledby={`title-${source.id}`}
					className={query.trim() ?
							   "filtered" :
							   undefined}
					id={source.id}
					ref={dnd.listRef(source.id)}>
					{
						source.items.map(
							card => (
								<li data-dragging={dragging.has(card.id) ||
												   undefined}
									data-item={card.id}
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

			<p>Drag a checked card to move all visible checks in its list, or use Add and Remove. Drag an unchecked card or use an arrow to move one card.</p>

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
						{search.A.trim() ?
						 `Add All Matches (${available.items.length})` :
						 "Add All"}
						<svg aria-hidden="true"
							 viewBox="0 0 24 24">
							<path d="m5 6 6 6-6 6m8-12 6 6-6 6" />
						</svg>
					</button>

					<button disabled={!toAdd.length}
							onClick={() => transfer(available,
													selected,
													toAdd,
													"checked")}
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
						{search.B.trim() ?
						 `Remove All Matches (${selected.items.length})` :
						 "Remove All"}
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
