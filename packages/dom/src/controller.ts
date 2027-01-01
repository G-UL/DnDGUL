import type {Id} from "@g-ul/dnd-core";
import type {ControllerOptions,
			 DndController,
			 DragOutcome,
			 DragSession} from "./index.js";
import {createSession} from "./session.js";
import {createDragOrigin} from "./drag-origin.js";
import {createPreview,
		resolveDrop} from "./preview.js";


const transferType = "application/x-dndgul";


export type Binding = | {readonly kind: "list",
						 readonly listId: Id,
						 readonly orientation: "vertical" |
											   "horizontal"}
					  | {readonly kind: "item",
						 readonly listId: Id,
						 readonly itemId: Id,
						 readonly draggable: string |
											 null};


/** Listen only in the source document and only for the current drag. */
function
watchCancellation(document: Document,
				  event: DragEvent,
				  cancel: () => void)
{
	const view = document.defaultView;
	const keydown = (key: KeyboardEvent) => {
		if (key.key === "Escape") cancel();
	};
	const visibility = () => {
		if (document.hidden) cancel();
	};

	document.addEventListener("keydown",
							  keydown,
							  true);
	document.addEventListener("visibilitychange",
							  visibility);
	view?.addEventListener("blur",
						   cancel);
	view?.addEventListener("pagehide",
						   cancel);

	// A later listener can veto dragstart, in which case dragend never fires.
	const timer = setTimeout(
		() => {
			if (event.defaultPrevented) cancel();
		},
		0
	);

	return () => {
		clearTimeout(timer);
		document.removeEventListener("keydown",
									 keydown,
									 true);
		document.removeEventListener("visibilitychange",
									 visibility);
		view?.removeEventListener("blur",
								  cancel);
		view?.removeEventListener("pagehide",
								  cancel);
	};
}


/** Create one independent scope for lists that can exchange items. */
export function createController<List, Item>(
	options: ControllerOptions<List, Item>
): DndController
{
	const bindings = new Map<HTMLElement, Binding>();
	const origin = options.handle !== undefined ||
				   options.noDrag !== undefined ?
				   createDragOrigin(bindings,
									options) :
				   undefined;
	const lists = new Map<Id, HTMLElement>();
	const items = new Map<Id, HTMLElement>();
	const preview = createPreview(bindings,
								  options);
	let disposed = false;
	let sequence = 0;
	let active: {element: HTMLElement,
				 session: DragSession,
				 cleanup: () => void} | undefined;


	function
	release()
	{
		if (!active) return ;

		const {session, cleanup} = active;
		active = undefined;
		origin?.reset();
		cleanup();

		return session;
	}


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
		const session = release();
		if (!session) return ;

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
			!transfer) return ;

		try
		{
			if (transfer.getData(transferType) !== "internal") return ;
		}
		catch (error)
		{
			cancel();
			throw error;
		}

		// Claim the session before callbacks can rerender, dispose or dispatch dragend.
		event.preventDefault();
		const session = release();
		if (!session) return ;

		let outcome: DragOutcome = {status: "cancelled"};
		try
		{
			const target = resolveDrop(this,
									   bindings,
									   event,
									   session,
									   options);
			if (!target.ok)
			{
				transfer.dropEffect = "none";
				outcome = {status: "rejected",
						   reason: target.reason};
				return ;
			}

			const {intent} = target.hit;
			const result = target.plan();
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
	clearPreview(listId: Id)
	{
		try
		{
			preview.clear(listId);
		}
		catch (error)
		{
			cancel();
			throw error;
		}
	}


	function
	leave(this: HTMLElement,
		  event: DragEvent)
	{
		if (!active ||
			(event.relatedTarget &&
			 "nodeType" in event.relatedTarget &&
			 this.contains(event.relatedTarget as Node))) return ;

		const binding = bindings.get(this);
		if (binding) clearPreview(binding.listId);
	}


	function
	start(this: HTMLElement,
		  event: DragEvent)
	{
		// A nested item's event also bubbles through its registered ancestors.
		if (event.target !== this ||
			event.defaultPrevented) return ;

		// Native text and control drags must keep their own data and default behavior.
		if (origin &&
			!origin.accepts(this)) return ;

		const binding = bindings.get(this);
		const transfer = event.dataTransfer;
		if (!transfer ||
			active ||
			binding?.kind !== "item" ||
			!lists.has(binding.listId)) return event.preventDefault();

		let session: DragSession |
					 undefined;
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

		const current = {element: this,
						 session,
						 cleanup: watchCancellation(this.ownerDocument,
													event,
													cancel)};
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
										leave);
			element.removeEventListener("drop",
										drop);

			return ;
		}

		element.removeEventListener("dragstart",
									start);
		element.removeEventListener("dragend",
									end);
		origin?.detach(element);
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
									 leave);
			element.addEventListener("drop",
									 drop);
		}
		else
		{
			if (origin) origin.attach(element);
			else element.setAttribute("draggable",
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
			else if (active) clearPreview(binding.listId);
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
