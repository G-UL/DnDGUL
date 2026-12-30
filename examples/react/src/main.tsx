import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {AdvancedLists} from "./advanced";
import {NestedLists} from "./nested";
import {SimpleLists,
		TypesLists} from "./simple";
import {TransferLists} from "./transfer";


const demos = {simple: SimpleLists,
			   nested: NestedLists,
			   types: TypesLists,
			   advanced: AdvancedLists,
			   transfer: TransferLists};
const Demo = demos[document.body.dataset.demo as keyof typeof demos] ?? SimpleLists;


createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Demo />
	</StrictMode>
);
