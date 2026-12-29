import type {IModule} from "angular";
import {expect,
		test,
		vi} from "vitest";
import {registerDnd} from "../../../packages/angularjs/src/index";


function
runtime()
{
	const modules = new Map<string, IModule>();

	return {
		module: vi.fn(
			(name: string, requires?: string[]) => {
				if (requires) modules.set(name,
										  {name,
										   requires,
										   directive: vi.fn()} as unknown as IModule);

				const current = modules.get(name);
				if (!current) throw new Error("[$injector:nomod] Module unavailable");

				return current;
			}
		)
	};
}


test(
	"registration preserves the module and isolates separate AngularJS runtimes",
	() => {
		const first = runtime();
		const second = runtime();
		const name = registerDnd(first);
		const original = first.module(name);
		expect(name).toBe("dndgul");
		expect(original.requires).toEqual([]);
		expect(registerDnd(first)).toBe(name);
		expect(first.module(name)).toBe(original);
		expect(original.directive).toHaveBeenCalledWith("dndDraggable",
														expect.any(Function));
		expect(original.directive).toHaveBeenCalledWith("dndList",
														expect.any(Function));
		expect(original.directive).toHaveBeenCalledTimes(2);
		expect(registerDnd(second)).toBe(name);
		expect(second.module(name)).not.toBe(original);
	}
);
test(
	"registration never replaces an unrelated module",
	() => {
		const angular = runtime();
		const original = angular.module("dndgul",
										["other"]);
		expect(() => registerDnd(angular)).toThrow("already in use");
		expect(angular.module("dndgul")).toBe(original);
	}
);
test(
	"unexpected lookup failures do not trigger module creation",
	() => {
		const angular = runtime();
		angular.module.mockImplementationOnce(
			() => {
				throw new Error("Lookup failed");
			}
		);
		expect(() => registerDnd(angular)).toThrow("Lookup failed");
		expect(angular.module).toHaveBeenCalledOnce();
	}
);
