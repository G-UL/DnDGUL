declare const
items: readonly string[];


// @ts-expect-error An insertion slot may be beyond the last item.
const item: string = items[0];


// @ts-expect-error An omitted ID differs from an explicitly undefined ID.
const selection: {id?: string} = {id: undefined};


export {};
