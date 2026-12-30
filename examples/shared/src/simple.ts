export type Card = {readonly id: string,
					readonly type?: "Task" | "Note",
					readonly locked?: boolean,
					readonly title: string};
export type Lane = {readonly id: "A" | "B",
					readonly items: readonly Card[]};


export const initialLists: readonly Lane[] = [
	{id: "A",
	 items: [{id: "A1",
			  title: "Sketch wireframes"},
			 {id: "A2",
			  title: "Pick a color palette"},
			 {id: "A3",
			  title: "Review typography"},
			 {id: "A4",
			  title: "Design icons"},
			 {id: "A5",
			  title: "Build a prototype"}]},
	{id: "B",
	 items: [{id: "B1",
			  title: "Write page copy"},
			 {id: "B2",
			  title: "Test navigation"},
			 {id: "B3",
			  title: "Check contrast"},
			 {id: "B4",
			  title: "Optimize images"},
			 {id: "B5",
			  title: "Publish release notes"}]}
];


export const simpleModel = {
	getListId: (list: Lane) => list.id,
	getItemId: (item: Card) => item.id,
	getItems: (list: Lane) => list.items,
	withItems: (list: Lane, items: readonly Card[]) => ({...list,
														 items})
};
