export type Entry = {readonly id: string,
					 readonly label: string,
					 readonly columns?: readonly Column[]};
export type Column = {readonly id: string,
					  readonly label: string,
					  readonly items: readonly Entry[]};


function
item(value: number): Entry
{
	return {id: `item-${value}`,
			label: `Item ${value}`};
}


function
container(id: number,
		  left: readonly Entry[],
		  right: readonly Entry[]): Entry
{
	const label = `Container ${id}`;

	return {id: `container-${id}`,
			label,
			columns: [{id: `left-${id}`,
					   label: `${label} · Left`,
					   items: left},
					  {id: `right-${id}`,
					   label: `${label} · Right`,
					   items: right}]};
}


const inner = container(3,
						[item(13)],
						[item(14)]);
export const initialTree: readonly Column[] = [
	{id: "A",
	 label: "Dropzone A",
	 items: [container(1,
					   [item(1),
						item(2)],
					   [item(3)]),
			 item(4),
			 item(5),
			 item(6)]},
	{id: "B",
	 label: "Dropzone B",
	 items: [container(2,
					   [item(10),
						item(11),
						item(12)],
					   [inner]),
			 item(7),
			 item(8),
			 item(9)]}
];


export const nestedModel = {
	getListId: (column: Column) => column.id,
	getItemId: (entry: Entry) => entry.id,
	getItems: (column: Column) => column.items,
	withItems: (column: Column, items: readonly Entry[]) => ({...column,
															  items}),
	children: {
		getLists: (entry: Entry) => entry.columns ?? [],
		withLists: (entry: Entry, columns: readonly Column[]) => ({...entry,
																   columns})
	}
};


/** Edit by stable ID even after a move or a previous rename. */
export function renameItem(
	tree: readonly Column[],
	id: string,
	label: string
): readonly Column[]
{
	return tree.map(column => nestedModel.withItems(
		column,
		column.items.map(entry => {
			if (entry.columns)

				return nestedModel.children.withLists(
					entry,
					renameItem(entry.columns,
							   id,
							   label)
				);

			return entry.id === id ?
				   {...entry,
					label} :
				   entry;
		})
	));
}


/** Skip the selected container's entire subtree when listing destinations. */
export function destinations(
	tree: readonly Column[],
	selection: string
): Column[]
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
