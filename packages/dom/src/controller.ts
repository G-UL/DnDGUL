import {planDrop,
		type Id} from "@dndgul/core";
import type {ControllerOptions,
			 DndController,
			 DragOutcome,
			 DragSession} from "./index.js";
import {createSession} from "./session.js";
import {createPreview,
		resolveDrop} from "./preview.js";


const transferType = "application/x-dndgul";


export type Binding = | {readonly kind: "list",
						 readonly listId: Id,
						 readonly orientation: "vertical" | "horizontal"}
					  | {readonly kind: "item",
						 readonly listId: Id,
						 readonly itemId: Id,
						 readonly draggable: string | null};


/** Create one independent scope for lists that can exchange items. */
export function createController<List, Item>(
	options: ControllerOptions<List, Item>
): DndController
{
	const bindings = new Map<HTMLElement, Binding>();
	const lists = new Map<Id, HTMLElement>();
	const items = new Map<Id, HTMLElement>();
	const preview = createPreview(bindings,
								  options.onPreview);
	let disposed = false;
	let sequence = 0;
	let active: {element: HTMLElement, session: DragSession} | undefined;


	function
	finish(session: DragSession,
		   outcome: DragOutcome)
	{
		try
		{
			preview.clear();
		}
		finally
		{
			options.onEnd?.(session,
							outcome);
		}
	}


	function
	cancel()
	{
		if (!active) return ;

		const {session} = active;
		active = undefined;
		finish(session,
			   {status: "cancelled"});
	}


	function
	drop(this: HTMLElement,
		 event: DragEvent)
	{
		const transfer = event.dataTransfer;
		if (!active ||
			event.defaultPrevented ||
			!transfer ||
			transfer.getData(transferType) !== "internal") return ;

		// Claim the session before callbacks can rerender, dispose or dispatch dragend.
		event.preventDefault();
		const {session} = active;
		active = undefined;
		let outcome: DragOutcome = {status: "cancelled"};
		try
		{
			const target = resolveDrop(this,
									   bindings,
									   event,
									   session);
			if (!target)
			{
				transfer.dropEffect = "none";
				outcome = {status: "rejected",
						   reason: "invalid-slot"};
				return ;
			}

			const {intent} = target;
			const result = planDrop(options.getSnapshot(),
									intent,
									options.model);
			if (!result.ok)
			{
				transfer.dropEffect = "none";
				outcome = {status: "rejected",
						   reason: result.reason};
				return ;
			}

			transfer.dropEffect = intent.effect;
			options.onCommit({intent,
							  next: result.next});
			outcome = {status: "committed"};
		}
		finally
		{
			finish(session,
				   outcome);
		}
	}


	function
	over(this: HTMLElement,
		 event: DragEvent)
	{
		if (!active ||
			event.defaultPrevented) return ;

		try
		{
			preview.over(this,
						 event,
						 active.session);
		}
		catch (error)
		{
			cancel();
			throw error;
		}
	}


	function
	start(this: HTMLElement,
		  event: DragEvent)
	{
		// A nested item's event also bubbles through its registered ancestors.
		if (event.target !== this ||
			event.defaultPrevented) return ;

		const binding = bindings.get(this);
		const transfer = event.dataTransfer;
		if (!transfer ||
			active ||
			binding?.kind !== "item" ||
			!lists.has(binding.listId)) return event.preventDefault();

		let session: DragSession | undefined;
		try
		{
			session = createSession(options,
									binding.listId,
									binding.itemId,
									++sequence);
			if (!session ||
				bindings.get(this) !== binding ||
				!lists.has(binding.listId)) return event.preventDefault();

			transfer.effectAllowed = 1 < session.allowedEffects.length ?
									 "copyMove" :
									 session.allowedEffects.includes("copy") ?
									 "copy" :
									 "move";
			// Keep application data local, including when dragging outside the page.
			transfer.setData(transferType,
							 "internal");
		}
		catch
		{
			return event.preventDefault();
		}

		const current = {element: this, session};
		active = current;
		try
		{
			options.onStart?.(session);
		}
		catch (error)
		{
			event.preventDefault();
			if (active === current) cancel();

			throw error;
		}

		if (active !== current) return event.preventDefault();

		// A later listener can veto dragstart, in which case dragend never fires.
		setTimeout(
			() => {
				if (active === current &&
					event.defaultPrevented) cancel();
			},
			0
		);
	}


	function
	end(event: DragEvent)
	{
		if (active &&
			event.target === active.element) cancel();
	}


	function
	detach(element: HTMLElement,
		   binding: Binding)
	{
		if (binding.kind === "list")
		{
			element.removeEventListener("dragover",
										over);
			element.removeEventListener("dragleave",
										preview.leave);
			element.removeEventListener("drop",
										drop);

			return ;
		}

		element.removeEventListener("dragstart",
									start);
		element.removeEventListener("dragend",
									end);
		if (binding.draggable === null) element.removeAttribute("draggable");
		else element.setAttribute("draggable",
								  binding.draggable);
	}


	function
	register(element: HTMLElement,
			 binding: Binding)
	{
		if (disposed) throw new Error("Controller is disposed");
		if (bindings.has(element)) throw new Error("Element is already registered");

		const isList = binding.kind === "list";
		const elements = isList ?
						 lists :
						 items;
		const id = isList ?
				   binding.listId :
				   binding.itemId;
		if (elements.has(id)) throw new Error(`Duplicate ${binding.kind} ID: ${id}`);

		if (isList)
		{
			element.addEventListener("dragover",
									 over);
			element.addEventListener("dragleave",
									 preview.leave);
			element.addEventListener("drop",
									 drop);
		}
		else
		{
			element.setAttribute("draggable",
								 "true");
			element.addEventListener("dragstart",
									 start);
			element.addEventListener("dragend",
									 end);
		}

		bindings.set(element,
					 binding);
		elements.set(id,
					 element);

		return () => {
			// An old cleanup must never unregister a replacement binding.
			if (bindings.get(element) !== binding) return ;

			bindings.delete(element);
			elements.delete(id);
			detach(element,
				   binding);
			if (active && (active.element === element ||
						   (isList &&
							active.session.sourceListId === id))) cancel();
			else if (active) preview.clear(binding.listId);
		};
	}


	return {
		registerList: (element, listId, orientation = "vertical") =>
			register(element,
					 {kind: "list",
					  listId,
					  orientation}),
		registerItem: (element, listId, itemId) =>
			register(element,
					 {kind: "item",
					  listId,
					  itemId,
					  draggable: element.getAttribute("draggable")}),
		dispose: () => {
			if (disposed) return ;

			disposed = true;
			for (const [element, binding] of bindings) detach(element,
															  binding);
			bindings.clear();
			lists.clear();
			items.clear();
			cancel();
		}
	};
}
