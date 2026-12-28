import {planDrop,
		type DropIntent} from "@dndgul/core";
import {useDnd} from "@dndgul/react";
import {useState} from "react";
import {initialTree,
		nestedModel,
		renameItem,
		type Column} from "../../shared/src/nested";
import {Heading} from "./heading";


/** Skip the selected container's entire subtree when listing destinations. */
function
destinations(tree: readonly Column[],
			 selection: string): Column[]
{
	const result: Column[] = [];
	for (const column of tree)
	{
		result.push(column);
		for (const entry of column.items)
		{
			if (entry.columns &&
				entry.id !== selection) result.push(...destinations(entry.columns,
																   selection));
		}
	}

	return result;
}


export function NestedLists()
{
	const [tree, setTree] = useState(initialTree);
	const [selection, setSelection] = useState("item-13");
	const [destination, setDestination] = useState("");
	const [position, setPosition] = useState("");
	const [draft, setDraft] = useState<string>();
	const [moves, setMoves] = useState(0);
	const [status, setStatus] = useState("Try moving Item 13 before Item 2.");
	const columns = destinations(tree,
								 selection);
	const source = columns.find(column => column.items.some(entry => entry.id === selection))!;
	const selected = source.items.find(entry => entry.id === selection)!;
	const target = columns.find(column => column.id === destination) ?? source;


	function
	select(id: string)
	{
		setSelection(id);
		setDestination("");
		setPosition("");
		setDraft(undefined);
	}


	function
	commit({intent, next}: {intent: DropIntent, next: readonly Column[]})
	{
		if (tree === next)
		{
			setStatus("Order unchanged.");
			return ;
		}

		const id = String(intent.itemIds[0]);
		const column = destinations(next, id).find(list => list.id === intent.targetListId)!;
		const moved = column.items.find(entry => entry.id === id)!;
		select(moved.id);
		setTree(next);
		setMoves(count => count + 1);
		setStatus(`Moved ${moved.label} to ${column.label}.`);
	}


	const dnd = useDnd({
		value: tree,
		model: nestedModel,
		onCommit: commit,
		onStart: ({sourceListId, itemIds}) => {
			const id = String(itemIds[0]);
			const parent = destinations(tree, id).find(column => column.id === sourceListId)!;
			const entry = parent.items.find(item => item.id === id)!;
			select(id);
			setStatus(`Dragging ${entry.label}. Press Escape to cancel.`);
		},
		onEnd: (_, outcome) => {
			if (outcome.status === "cancelled") setStatus("Move cancelled.");
			if (outcome.status === "rejected") setStatus("Move rejected.");
		}
	});


	function
	move()
	{
		const intent: DropIntent = {sourceListId: source.id,
									itemIds: [selection],
									targetListId: target.id,
									slot: position === "" ? target.items.length : Number(position),
									effect: "move"};
		const result = planDrop(tree,
								intent,
								nestedModel);
		if (result.ok) commit({intent,
							   next: result.next});
		else setStatus("Move rejected.");
	}


	function
	reset()
	{
		setTree(initialTree);
		select("item-13");
		setMoves(0);
		setStatus("Original order restored.");
	}


	function
	list(column: Column): React.JSX.Element
	{
		return (
			<ul aria-label={column.label}
				id={column.id}
				key={column.id}
				ref={dnd.listRef(column.id)}>
				{column.items.map(
					entry => (
						<li className={entry.columns ? "container" : undefined}
							data-item={entry.id}
							key={entry.id}
							ref={dnd.itemRef(column.id,
											 entry.id)}>
							<button aria-pressed={entry.id === selection}
									onClick={() => select(entry.id)}
									type="button">
								{entry.label}
							</button>
							{entry.columns && (
								<div className="columns">
									{entry.columns.map(list)}
								</div>
							)}
						</li>
					)
				)}
			</ul>
		);
	}


	return (
		<>
			<Heading current="nested"
					 reset={reset} />

			<p>Drag an item or a whole container by its title. Select an item to edit its number. You can also move either with the controls.</p>

			<form id="editor"
				  onSubmit={event => {
					  event.preventDefault();
					  move();
				  }}>
				<strong id="selected">{selected.label}</strong>
				<label>Item number
					<input disabled={!!selected.columns}
						   id="number"
						   max="999"
						   min="1"
						   onChange={event => {
							   const input = event.currentTarget;
							   setDraft(input.value);
							   if (!input.validity.valid) return ;

							   const label = `Item ${input.valueAsNumber}`;
							   setTree(renameItem(tree, selection, label));
							   setStatus(`Updated ${label}.`);
						   }}
						   onKeyDown={event => {
							   if (event.key === "Enter") event.preventDefault();
						   }}
						   required
						   type="number"
						   value={selected.columns ? "" : draft ?? selected.label.slice("Item ".length)} />
				</label>

				<label>Destination
					<select id="destination"
							onChange={event => {
								setDestination(event.target.value);
								setPosition("");
							}}
							value={target.id}>
						{columns.map(
							column => (
								<option key={column.id}
										value={column.id}>
									{column.label}
								</option>
							)
						)}
					</select>
				</label>

				<label>Position
					<select id="position"
							onChange={event => setPosition(event.target.value)}
							value={position}>
						<option value="">At end</option>
						{target.items.map(
							(entry, index) => entry.id !== selection && (
								<option key={entry.id}
										value={index}>
									Before {entry.label}
								</option>
							)
						)}
					</select>
				</label>

				<button type="submit">Move</button>
			</form>

			<div className="board">
				{tree.map(
					column => (
						<section key={column.id}>
							<h2>{column.label}</h2>
							{list(column)}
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
