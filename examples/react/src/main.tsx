import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {NestedLists} from "./nested";
import {SimpleLists,
		TypesLists} from "./simple";
import {TransferLists} from "./transfer";


const demos = {simple: SimpleLists,
			   nested: NestedLists,
			   types: TypesLists,
			   transfer: TransferLists};
const Demo = demos[document.body.dataset.demo as keyof typeof demos] ?? SimpleLists;


createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Demo />
	</StrictMode>
);
