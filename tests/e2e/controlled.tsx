import {StrictMode,
		useState} from "react";
import {createRoot} from "react-dom/client";
import {useDnd} from "../../packages/react/src/index";


type Card = {id: number,
			 title: string};
type Lane = {name: string,
			 cards: readonly Card[]};


function
Board({record}: {record: (event: string) => void})
{
	const [value, setValue] = useState<readonly Lane[]>([
		{name: "A",
		 cards: [{id: 13,
				  title: "Original"}]},
		{name: "B",
		 cards: []}
	]);
	const [lockOnStart, setLockOnStart] = useState(false);
	const [locked, setLocked] = useState(false);
	const title = value[0]?.cards[0]?.title;
	const dnd = useDnd<Lane, Card>({
		value,
		model: {
			getListId: lane => lane.name,
			getItems: lane => lane.cards,
			getItemId: card => card.id,
			withItems: (lane, cards) => ({...lane,
										  cards}),
			rules: {target: lane => ({disabled: locked &&
												lane.name === "B"})}
		},
		onStart: () => {
			// Simulate an external edit while the same card stays mounted.
			setValue([{name: "A",
					   cards: [{id: 13,
								title: "Edited"}]},
					  {name: "B",
					   cards: []}]);
			setLocked(lockOnStart);
		},
		onCommit: ({next}) => {
			record(`commit ${title}`);
			setValue(next);
		},
		onEnd: (_, outcome) => {
			const result = outcome.status === "rejected" ?
						   outcome.reason :
						   outcome.status;
			record(`${result} ${locked ? "locked" : "open"}`);
		}
	});

	return (
		<>
			<label>
				<input onChange={event => setLockOnStart(event.target.checked)}
					   type="checkbox" />
				Lock B during drag
			</label>

			{value.map(
				lane => (
					<ul id={lane.name}
						key={lane.name}
						ref={dnd.listRef(lane.name)}
						style={{minHeight: 120}}>
						{
							lane.cards.map(
								card => (
									<li key={card.id}
										ref={dnd.itemRef(lane.name,
														 card.id)}>
										{card.title}
									</li>
								)
							)
						}
					</ul>
				)
			)}
		</>
	);
}


// A stable ref confirms that the development build replayed the initial attachment.
function
countAttachments(element: HTMLButtonElement | null)
{
	if (!element) return ;

	element.dataset.attachments = String(Number(element.dataset.attachments ?? 0) + 1);
}


function
Harness()
{
	const [generation, setGeneration] = useState(0);
	const [events, setEvents] = useState<readonly string[]>([]);
	const record = (event: string) => setEvents(previous => [...previous,
															event]);

	return (
		<>
			<button onClick={() => setGeneration(previous => previous + 1)}
					ref={countAttachments}>
				Remount
			</button>
			<Board key={generation}
				   record={record} />
			<output>{events.join(", ")}</output>
		</>
	);
}


createRoot(document.body).render(
	<StrictMode>
		<Harness />
	</StrictMode>
);
