import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {NestedLists} from "./nested";
import {SimpleLists} from "./simple";


const Demo = document.body.classList.contains("nested") ?
			 NestedLists :
			 SimpleLists;


createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Demo />
	</StrictMode>
);
