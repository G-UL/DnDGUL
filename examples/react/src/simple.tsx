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


const icons = {
	up: "m6 15 6-6 6 6",
	down: "m6 9 6 6 6-6",
	transfer: "M4 12h16m-7-7 7 7-7 7"
};
type Action = keyof typeof icons;


export function SimpleLists()
{
	const [lists, setLists] = useState(initialLists);
	const [moves, setMoves] = useState(0);
	const [status, setStatus] = useState("Ready to drag");
	const board = useRef<HTMLDivElement>(null);
	const pending = useRef<{id: string, action: Action} | null>(null);


	// A cross-list move mounts a new row. Restore focus after React renders it.
	useLayoutEffect(
		() => {
			if (!pending.current) return ;

			const {id, action} = pending.current;
			pending.current = null;
			const row = board.current?.querySelector(`[data-item="${CSS.escape(id)}"]`);
			const button = row?.querySelector<HTMLButtonElement>(`.${action}:enabled`) ??
						   row?.querySelector<HTMLButtonElement>(".transfer");
			button?.focus();
		},
		[lists]
	);


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Lane[]},
		   action: Action = "transfer")
	{
		if (next === lists)
		{
			setStatus("Order unchanged");
			return ;
		}

		const id = intent.itemIds[0];
		const target = next.find(list => list.id === intent.targetListId)!;
		const position = target.items.findIndex(item => item.id === id) + 1;
		pending.current = {id: String(id),
						   action};
		setLists(next);
		setMoves(count => count + 1);
		setStatus(`Moved ${id} to List ${target.id}, position ${position}.`);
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
	reset()
	{
		setLists(initialLists);
		setMoves(0);
		setStatus("Original order restored.");
	}


	function
	row(list: Lane,
		card: Card,
		index: number)
	{
		const other = lists.find(candidate => candidate.id !== list.id)!;


		function
		action(name: Action,
			   target: Lane,
			   slot: number,
			   disabled = false)
		{
			const label = name === "transfer" ?
						  `Move ${card.id} to List ${target.id}` :
						  `Move ${card.id} ${name}`;
			const move = () => {
				const intent: DropIntent = {sourceListId: list.id,
											itemIds: [card.id],
											targetListId: target.id,
											slot,
											effect: "move"};
				const result = planDrop(lists,
										intent,
										simpleModel);
				if (result.ok) commit({intent,
									   next: result.next},
									  name);
			};

			return (
				<button aria-label={label}
						className={name}
						disabled={disabled}
						onClick={move}
						title={label}
						type="button">
					<svg aria-hidden="true"
						 viewBox="0 0 24 24">
						<path d={icons[name]} />
					</svg>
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
				{action("up", list, index - 1, index === 0)}
				{/* Slots refer to the list before removing the moving card. */}
				{action("down", list, index + 2, index === list.items.length - 1)}
				{action("transfer", other, other.items.length)}
			</li>
		);
	}


	return (
		<>
			<div className="heading">
				<div>
					<nav aria-label="React demos">
						<a aria-current="page"
						   href="./">
							Simple lists
						</a>
					</nav>
					<h1>React</h1>
				</div>

				<button id="reset"
						onClick={reset}
						type="button">
					<svg aria-hidden="true"
						 viewBox="0 0 24 24">
						<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7" />
					</svg>
					Reset
				</button>
			</div>

			<p>Drag a card to reorder it or move it between lists. You can also use the arrow buttons.</p>

			<div className="board"
				 ref={board}>
				{lists.map(
					list => (
						<section key={list.id}>
							<h2 id={`title-${list.id}`}>
								List {list.id} <span>{list.items.length}</span>
							</h2>

							<ul aria-labelledby={`title-${list.id}`}
								id={list.id}
								ref={dnd.listRef(list.id)}>
								{list.items.map((card, index) => row(list, card, index))}
							</ul>
						</section>
					)
				)}
			</div>

			<footer>
				<span role="status">{status}</span>
				<span id="moves">{moves === 1 ? "1 move" : `${moves} moves`}</span>
			</footer>
		</>
	);
}
