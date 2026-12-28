import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {SimpleLists} from "./simple";


createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<SimpleLists />
	</StrictMode>
);
