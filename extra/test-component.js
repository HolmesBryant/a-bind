/**
 * @file test-component.js
 * @description Web Component demonstrating how to integrate `ABind`,
 * `ABindgroup`, `ARepeat`, and `crosstownBus` into a Shadow DOM custom element.
 *
 * Key integration patterns shown in this file:
 * 1. **Binding Scope (`<a-bindgroup>`)**: Using `model="this"` inside the Shadow DOM
 *    template so descendant `<a-bind>` and `<a-repeat>` elements bind directly to the
 *    custom element instance.
 *
 * 2. **Reactive Model Updates (`ABind.update`)**: Calling `ABind.update(this, prop, value)`
 *    inside `attributeChangedCallback`, property setters, and bus subscriptions whenever
 *    component state changes programmatically.
 *
 * 3. **Layout Transparency**: Styling `a-bind, a-repeat { display: contents }` so
 *    binding wrapper elements do not interfere with Flex/Grid layouts.
 *
 * 4. **Light DOM Template Projection**: Stamping a user-provided `<template>` into the
 *    Shadow DOM inside `<a-bindgroup>` so slotted controls automatically inherit the
 *    component's binding context.
 *
 * 5. **Cross-Component Sync (`crosstownBus`)**: Sharing state across multiple component
 *    instances via `crosstownBus.hopOn()` and `crosstownBus.announce()`.
 */

import styles from './styles.css' with { type: 'css' };
import ABind, { crosstownBus } from '../dist/a-bind.js';

/**
 * A demonstration custom element showcasing two-way data binding, attribute reflection,
 * and cross-instance state synchronization with ABind.
 *
 * @extends HTMLElement
 *
 * @example
 * <!-- Bind a text input to `this.textValue` via `this.value` -->
 * <test-component property="textValue" newval="Updated Text">
 *   <span slot="label">Text Input</span>
 *   <template>
 *     <!-- Inherits `model="this"` and default `prop="value"` from the Shadow DOM's <a-bindgroup> -->
 *     <a-bind>
 *       <input type="text">
 *     </a-bind>
 *   </template>
 * </test-component>
 */
export default class TestComponent extends HTMLElement {
	/**
	 * Name of the demo property on this instance that `value` mirrors (set via the `property` attribute).
	 * @type {string}
	 * @private
	 */
	#property = '';

	/**
	 * Target value applied when the user clicks the "set to ..." button (set via the `newval` attribute).
	 * @type {*}
	 * @private
	 */
	#newval = '';

	/**
	 * Tracks whether the element is currently connected to the document DOM.
	 * @type {boolean}
	 * @private
	 */
	#connected = false;

	/**
	 * Cleanup callback returned by `crosstownBus.hopOn()` to unsubscribe on disconnect or property change.
	 * @type {Function|null}
	 * @private
	 */
	#unsubscribe = null;

	/** @type {string} Default model value when `property="buttonValue"`. */
	buttonValue = "Initial Value";

	/** @type {string} Default model value when `property="checkboxValue"`. */
	checkboxValue = 'bar';

	/** @type {string} Default model value when `property="colorValue"`. */
	colorValue = "#cd5c5c";

	/** @type {string} Default HTML content when `property="editableContent"`. */
	editableContent = "<p>Eiusmod magna eiusmod anim</p>";

	/** @type {boolean} Default boolean state when `property="isChecked"`. */
	isChecked = true;

	/**
	 * Sample list of primitive string options for `<a-repeat>` / `<select>` binding demos.
	 * @type {string[]}
	 */
	optionsA = ['foo', 'bar', 'baz', 'boom'];

	/**
	 * Sample list of `{ value, label }` option objects for `<a-repeat>` / `<select>` binding demos.
	 * @type {Array<{value: string, label: string}>}
	 */
	optionsB = [
		{value: 'foo', label: 'FOO!'},
		{value: 'bar', label: 'BAR!'},
		{value: 'baz', label: 'BAZ!'},
		{value: 'boom', label: 'BOOM!'},
	];

	/** @type {string} Default model value when `property="radioValue"`. */
	radioValue = 'bar';

	/** @type {number} Default numeric state when `property="rangeValue"`. */
	rangeValue = 30;

	/** @type {string} Default model value when `property="selectedValue"`. */
	selectedValue = "bar";

	/**
	 * Sample multi-select array state for array-based binding demos.
	 * @type {string[]}
	 */
	selectedArray = ['foo', 'baz'];

	/** @type {string} Default model value when `property="textValue"`. */
	textValue = "Initial Text";

	/**
	 * Backing store for the active `value` bound to the UI.
	 * @type {*}
	 * @private
	 */
	#value = null;

	/**
	 * Attributes watched by `attributeChangedCallback`.
	 * Changes to these attributes are parsed and forwarded to `ABind.update()`.
	 * @type {string[]}
	 */
	static observedAttributes = [
		'newval',
		'property'
	];

	/**
	 * Shared Shadow DOM template for all `TestComponent` instances.
	 *
	 * ABind directives used in this template:
	 * - `a-bind, a-repeat { display: contents }`: Keeps binding wrapper elements out of CSS box layout.
	 * - `<a-bindgroup model="this" prop="value">`: Sets the host element (`this`) as the binding model
	 *   and `value` as the default property for all nested bindings (including injected `<template>` content).
	 * - `<a-bind pull prop="property" elem-prop="textContent">`: One-way pull from `this.property` into `<code>.textContent`.
	 * - `<a-bind pull prop="value"><output></output></a-bind>`: One-way pull displaying `this.value` in `<output>`.
	 * - `<a-bind push prop="value" event="click">` wrapping `<a-bind pull prop="newval">`:
	 *   Pulls `this.newval` onto the `<button>`'s value and pushes it back to `this.value` when `click` fires.
	 * - `<a-bind prop="newval" elem-prop="textContent">`: Displays `this.newval` inside the button's `<span>`.
	 *
	 * @type {HTMLTemplateElement}
	 */
	static template = document.createElement('template');
	static {
		this.template.innerHTML = `
			<style>
				a-bind, a-repeat { display: contents }
			</style>

			<a-bindgroup model="this" prop="value" class="flex stretch">
					<div class="card flex column flex1">
						<span>
							<strong>Property:</strong>
							<a-bind pull prop="property" elem-prop="textContent">
								<code>...</code>
							</a-bind>
						</span>

						<span>
							<a-bind pull prop="value">
								<output></output>
							</a-bind>

							<a-bind push prop="value" event="click">
								<a-bind pull prop="newval">
									<button>set to
										<a-bind prop="newval" elem-prop="textContent">
											<span></span>
										</a-bind>
									</button>
								</a-bind>
							</a-bind>
						</span>
					</div>

					<div class="card flex column flex1">
						<span>
							<slot name="label"></slot>
						</span>

						<div id="userTmplContainer"></div>
					</div>
			</a-bindgroup>

			<details class="smooth">
				<summary class="nofrills">Code</summary>
				<a-code highlight id="code">
				</a-code>
			</details>
			<hr>
		`;
	}

	/**
	 * Initializes the open Shadow DOM, applies adopted stylesheets, and clones
	 * the static template containing the `<a-bindgroup>` binding root.
	 */
	constructor() {
		super();
		this.attachShadow({ mode: 'open' });
		this.shadowRoot.adoptedStyleSheets = [styles];
		this.shadowRoot.append(TestComponent.template.content.cloneNode(true));
	}

	/**
	 * Synchronizes observed HTML attributes with internal component state and
	 * notifies ABind so bound Shadow DOM elements update immediately.
	 *
	 * @param {string} attr - Name of the attribute that changed (`'property'` or `'newval'`).
	 * @param {string|null} oldValue - Previous attribute value.
	 * @param {string|null} newValue - New attribute value.
	 */
	attributeChangedCallback(attr, oldValue, newValue) {
		if (newValue === oldValue) return;

		if (attr === 'property') {
			this.#property = newValue;
			this.#value = this[newValue];
			if (this.#connected) this.#subscribe();
		}

		if (attr === 'newval') {
			// prepare values for JSON.parse;
			// values starting with `[` are converted to arrays.
			let converted = newValue.replace(/[']/g, '"');
			if (!converted.startsWith('[')) converted = `"${converted}"`;
			newValue = JSON.parse(converted);
			this.#newval = newValue;
		}

		// Notify ABind that the attribute-backed property on `this` has changed
		ABind.update(this, attr, newValue);
	}

	/**
	 * Lifecycle hook invoked when the element is inserted into the DOM.
	 *
	 * Moves the consumer-provided `<template>` content into `#input-userTmplContainer` inside the
	 * Shadow DOM's `<a-bindgroup>` so any `<a-bind>` or `<a-repeat>` elements inside
	 * the template inherit `model="this"` and `prop="value"`, then subscribes to `crosstownBus`.
	 */
	connectedCallback() {
		const userTmplContainer = this.shadowRoot.getElementById('userTmplContainer');
		const codeContainer = this.shadowRoot.getElementById('code');
		const userTmpl = this.querySelector('template');
		const labelSlot = this.shadowRoot.querySelector('slot[name="label"]');
		const label = labelSlot.assignedElements()[0];
		const input = userTmplContainer.querySelector('input, select, textarea');

		if (label && input) input.setAttribute('aria-label', label.textContent);
		if (userTmpl) {
			userTmplContainer.append(userTmpl.content.cloneNode(true));
			codeContainer.textContent = `
				${userTmpl.outerHTML}
			`;
		}

		this.#connected = true;
		this.#subscribe();
	}

	/**
	 * Lifecycle hook invoked when the element is removed from the DOM.
	 * Unsubscribes from `crosstownBus` to prevent memory leaks.
	 */
	disconnectedCallback() {
		this.#connected = false;
		this.#unsubscribe?.();
		this.#unsubscribe = null;
	}

	/**
	 * Example ABind event handler method that can be invoked from declarative
	 * bindings in the component's template.
	 *
	 * @param {Event} event - The DOM event that triggered the binding.
	 * @param {HTMLElement} bound - The bound target element.
	 * @param {Object} model - The bound model object (typically this component instance).
	 */
	notify(event, bound, model) {
		alert(bound.value);
	}

	/**
	 * Subscribes to `crosstownBus` on a channel scoped to `#property` so all
	 * `<test-component>` instances sharing the same `property` stay synchronized.
	 * Incoming updates call `ABind.update()` to refresh local bindings without
	 * re-announcing back to the bus.
	 *
	 * @private
	 */
	#subscribe() {
		this.#unsubscribe?.();
		if (!this.#property) return;

		this.#unsubscribe = crosstownBus.hopOn(
			`test-component::${this.#property}`,
			(value) => {
				if (this.#value === value) return;
				this.#value = value;
				ABind.update(this, 'value', value);
			}
		);
	}

	/**
	 * The parsed value applied when clicking the component's "set to" button.
	 * Setting this property reflects to the `newval` attribute, which triggers
	 * `attributeChangedCallback` and `ABind.update()`.
	 *
	 * @type {*}
	 */
	get newval() { return this.#newval }
	/** @param {*} value */
	set newval(value) { this.setAttribute('newval', value) }

	/**
	 * The name of the component property currently bound to `value` and synced via `crosstownBus`.
	 * Setting this property reflects to the `property` attribute, which initializes `value`,
	 * updates the bus subscription, and calls `ABind.update()`.
	 *
	 * @type {string}
	 */
	get property() { return this.#property }
	/** @param {string} value */
	set property(value) { this.setAttribute('property', value) }

	/**
	 * The active bound value for this component instance.
	 *
	 * When written (either programmatically or via an `<a-bind push>` interaction):
	 * 1. Updates `#value`.
	 * 2. Calls `ABind.update(this, 'value', this.#value)` to refresh local bindings.
	 * 3. Calls `crosstownBus.announce()` so other instances sharing `property` also update.
	 *
	 * @type {*}
	 */
	get value() { return this.#value }
	/** @param {*} value */
	set value(value) {
		this.#value = value;
		// This only updates the current instance
		ABind.update(this, 'value', this.#value);

		// This updates all instances of <test-component>
		if (this.#property) {
			crosstownBus.announce(`test-component::${this.#property}`, value);
		}
	}
}

if (!customElements.get('test-component')) customElements.define('test-component', TestComponent);
