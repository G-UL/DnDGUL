import angular from "angular";
import {registerDnd} from "@dndgul/angularjs";


const app = angular.module("preview",
						   [registerDnd(angular)]);
app.controller(
	"PreviewController",
	function (this: {version: string})
	{
		this.version = angular.version.full;
	}
);
angular.bootstrap(document.querySelector("main")!,
				  [app.name],
				  {strictDi: true});
