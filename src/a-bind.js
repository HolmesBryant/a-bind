/**
 * @file a-bind.js
 * Declarative data-binding and templating for Custom Elements and ESM Modules.
 * @author Holmes Bryant <Holmes Bryant <https://github.com/HolmesBryant>
 * @license GPL-3.0
 * @version 3.8
 */

import { scheduler } from './Schedule.js';
import Bus, { crosstownBus } from './Bus.js';
import { loader } from './Loader.js';
import PathResolver from './PathResolver.js';
import Logger from './Logger.js';

export {
  scheduler,
  crosstownBus,
  loader,
  PathResolver,
  Logger
};

export default class ABind extends HTMLElement {
  #debug;
  #elemProp = 'value';
  #event = 'input';
  #func;
  #modelKey;
  #attr;
  #once = false;
  #prop;
  #pull = false;
  #push = false;
  #target;
  #throttle = 0;

  /* only relevant if model is an HTML element */
  #modelEvent = 'input';

  #abortController;
  #bound;
  #busKey;
  #currentValue;
  #group;
  #initIdx = 0;
  #inputTimer;
  #isConnected = false;
  #isUpdatingBound = false;
  #isUpdatingModel = false;
  #model;
  #observer;
  #updateManager = scheduler;
  #updateSubscribers;

  // -- Static --

  /**
   * List of observed attributes.
   * @static
   * @returns {string[]} ['model', 'prop', 'attr', 'elem-prop', 'event', 'func', 'once', 'pull', 'push', 'target', 'throttle']
   */
  static observedAttributes = [
    'model',
    'prop',
    'attr',
    'elem-prop',
    'event',
    'func',
    'once',
    'pull',
    'push',
    'target',
    'throttle'
  ];

  /**
   * Static helper to announce an update to the global event bus.
   * Useful for manually triggering updates from outside the element.
   *
   * @param {object|string} model - The model object or identifier.
   * @param {string} property - The property name on the model.
   * @param {any} value - The new value.
   */
  static update(model, property, value) {
    const key = Bus.getKey(model, property);
    crosstownBus.announce(key, value);
  }

  constructor() { super(); }

  // --- Lifecycle ---

  /**
   * Called when an observed attribute has been added, removed, updated, or replaced.
   * Parses attributes and re-initializes binding if needed.
   * @param {string} attr - The attribute name.
   * @param {string} oldval - The old value.
   * @param {string} newval - The new value.
   */
  attributeChangedCallback(attr, oldval, newval) {
    if (oldval === newval) return;
    switch (attr) {
      case 'elem-prop':
        this.#elemProp = newval;
        break;
      case 'event':
        this.#event = newval;
        break;
      case 'func':
        this.#func = newval;
        break;
      case 'model':
        this.#modelKey = newval;
        // model is resolved in reinit();
        break;
      case 'attr':
        this.#attr = newval;
        break;
      case 'once':
        this.#once = this.hasAttribute('once');
        break;
      case 'prop':
        this.#prop = newval;
        break;
      case 'pull':
        this.#pull = this.hasAttribute('pull');
        break;
      case 'push':
        this.#push = this.hasAttribute('push');
        break;
      case 'target':
        this.#target = newval;
        break;
      case 'throttle':
        this.#throttle = parseInt(newval) || 0;
        break;
    }

    if (this.#isConnected && ['model', 'prop', 'attr'].includes(attr)) {
      this.#updateManager.defer(this, null, () => {
        if (this.#isConnected) this.#reinit();
      }, this);
    }
  }

  /**
   * Called when the element is connected to the DOM.
   * Sets up MutationObservers to wait for child elements and initializes bindings.
   */
  connectedCallback() {
    this.#isConnected = true;

    // If 'model' was set before upgrade, reset it to trigger the setter.
    if (this.hasOwnProperty('model')) {
      let value = this.model;
      delete this.model;
      this.model = value;
    }

    this.#observer = new MutationObserver(() => this.#handleMutation());

    // check if there's a bound element already
    const bound = this.#getBoundElement();

    if (!bound && !this.target) {
      console.debug('a-bind: Waiting for valid child.');
      this.#observer.observe(this, { childList: true, subtree: true });
    } else {
      this.#init();
    }
  }

  /**
   * Called when the element is disconnected from the DOM.
   * Cleans up observers, event listeners, and pending throttle timers.
   */
  disconnectedCallback() {
    this.#teardown();
    if (this.#group) this.#group.unregister(this);
    if (this.#observer) this.#observer.disconnect();
    this.#updateSubscribers = null;
    this.#isConnected = false;
    this.#model = null;
    this.#bound = null;
    this.log?.('disconnectedCallback()', this.#logProps());
  }

  // -- Public --

  /**
   * Main entry point for applying updates to the DOM or Model.
   * Handles attribute binding, boolean updates, CSS variables, nested paths,
   * and W3C-equivalent formatting across all bound HTML elements.
   *
   * @param {HTMLElement} target - The element to update.
   * @param {string} name - The property, attribute, or CSS variable name.
   * @param {any} value - The value to apply.
   * @returns {void}
   */
  applyUpdate(target, name, value) {
    if (!this.#isConnected || !target || typeof name !== 'string') return;

    const isBoundTarget = (target === this.#bound);
    if (isBoundTarget) this.#isUpdatingBound = true;

    try {
      // Check if the target is the focused element within its own scope (Document or ShadowRoot).
      // This prevents loopback updates from resetting the caret while typing.
      if (target.getRootNode) {
        const root = target.getRootNode();
        if (root.activeElement === target && target.isContentEditable) {
          return;
        }
      }

      // Bind to attribute of bound element ($attr)
      if (name.startsWith('$')) {
        const attrName = name.slice(1);

        // Handle removal for null/undefined/false
        if (value === null || value === undefined || value === false) {
          target.removeAttribute(attrName);
        } else {
          // Handle boolean attributes (true becomes empty string: disabled="")
          const attrValue = (value === true) ? '' : String(this.#serializeValue(value));
          target.setAttribute(attrName, attrValue);
        }

        this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
        return;
      }

      // Boolean update logic (checkboxes & radios)
      if (target instanceof HTMLElement && (target.type === 'checkbox' || target.type === 'radio')) {
        if (name === 'checked' || name === this.#elemProp) {
          this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
          return this.#handleBooleanUpdate(target, value);
        }
      }

      // CSS variables
      if (name.startsWith('--') && target.style) {
        this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
        return target.style.setProperty(name, value);
      }

      // Nested paths
      if (name.includes('.')) {
        this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
        return this.#handleNestedUpdate(target, name, value);
      }

      // Prevent "selectedOptions" from triggering list replacement.
      // Redirect it to "value" to handle multi-selection updates correctly.
      if (target instanceof HTMLSelectElement && name === 'selectedOptions') {
        name = 'value';
      }

      // Multi-select <select multiple>
      if (target instanceof HTMLSelectElement && target.multiple && name === 'value') {
        if (value === null || value === undefined) value = [];
        const values = Array.isArray(value) ? value : [value];

        for (const option of target.options) {
          const optVal = option.hasAttribute('value') ? option.value : option.text;
          option.selected = values.some(v => this.#valuesMatch(v, optVal));
        }

        this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
        return;
      }

      // Standard property/attribute
      let parsedValue = this.#parsedValue(value, target);

      // Single <select>
      if (target instanceof HTMLSelectElement && !target.multiple && name === 'value') {
        target.value = parsedValue;

        if (target.selectedIndex === -1 && value !== null && value !== undefined) {
          for (const option of target.options) {
            const optVal = option.hasAttribute('value') ? option.value : option.text;
            if (this.#valuesMatch(value, optVal)) {
              option.selected = true;
              break;
            }
          }
        }

        this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
        return;
      }

      if (name in target || !(target instanceof Element)) {
        try {
          const isBuiltInElement = target instanceof HTMLElement && !target.localName.includes('-');

          if (isBuiltInElement) {
            const propType = typeof target[name];

            if (propType === 'boolean') {
              const boolVal = this.#tryParseBoolean(parsedValue);
              parsedValue = (boolVal !== undefined) ? boolVal : Boolean(parsedValue);
            } else if (propType === 'number') {
              const numVal = this.#tryParseNumber(parsedValue);
              if (numVal !== undefined) parsedValue = numVal;
            } else if ((target.type === 'number' || target.type === 'range') && name === 'value') {
              const numVal = this.#tryParseNumber(parsedValue);
              if (numVal !== undefined) parsedValue = String(numVal);
            } else if (propType === 'string') {
              parsedValue = this.#serializeValue(parsedValue);
            }
          }

          target[name] = parsedValue;

          // Fallback for number/range inputs if string contained extra formatting like "$12.34"
          if (
            (target.type === 'number' || target.type === 'range') &&
            name === 'value' &&
            !target[name] &&
            parsedValue !== 0 &&
            parsedValue !== '0'
          ) {
            const cleaned = parseFloat(String(parsedValue).replace(/[^.\-\deE+]/g, ''));
            if (Number.isFinite(cleaned)) target[name] = cleaned;
          }
        } catch (error) {
          if (typeof target.setAttribute === 'function') {
            target.setAttribute(name, this.#serializeValue(value));
          } else {
            console.warn(`a-bind: Failed to set property "${name}"`, error, target);
          }
        }
      } else {
        if (value === null || value === undefined) {
          target.removeAttribute(name);
        } else {
          target.setAttribute(name, this.#serializeValue(value));
        }
      }

      this.log?.('#applyUpdate()', this.#logProps({target, name, value}));
    } finally {
      if (isBoundTarget) this.#isUpdatingBound = false;
    }
  }

  // -- Private --

  /**
   * Sets up event listeners on the bound element (View -> Model) and
   * subscriptions to the Bus (Model -> View).
   * @private
   */
  #addListeners() {
    if (!this.#model) {
      return console.warn('a-bind.addListeners(): No model present, aborting.', this);
    }

    const prop = this.#prop || this.#attr;

    // Element -> Model (Event)
    if (!this.#pull) {
      this.log?.('#addListeners() : event', this.#logProps({event: this.#event}));
      this.#bound.addEventListener(this.#event, event => {
        if (this.#isUpdatingBound) return;
        let value = this.#bound[this.#elemProp];
        const isCheckbox = this.#bound instanceof HTMLInputElement && this.#bound.type === 'checkbox';

        // checkbox Array Mutation OR Boolean Toggle
        if (isCheckbox && this.#model) {
          const currentModelVal = this.#getPropertyValue(this.#model, prop);

          if (Array.isArray(currentModelVal)) {
            const boxValue = this.#tryParseJson(this.#bound.value) ?? this.#bound.value;
            const isChecked = this.#bound.checked;
            // Clone array to trigger immutability detection/reactivity
            value = isChecked
              ? (currentModelVal.some(item => this.#valuesMatch(item, boxValue))
                  ? currentModelVal
                  : [...currentModelVal, boxValue])
              : currentModelVal.filter(item => !this.#valuesMatch(item, boxValue));
          } else if (typeof currentModelVal === 'boolean') {
            // If boolean, ignore 'value' attribute and toggle state
            value = this.#bound.checked;
          } else if (!this.#bound.checked) {
            // even if bound element has a value, if not checked set value to null
            value = null;
          }
        }

        // Multi-select
        if (this.#bound instanceof HTMLSelectElement && this.#bound.multiple) {
          value = Array.from(this.#bound.selectedOptions).map(option => {
            const raw = option.hasAttribute('value') ? option.value : option.text;
            return this.#tryParseJson(raw) ?? raw;
          });
        }

        this.#updateModel(value, event);
      }, { signal: this.#abortController.signal });
    }

    // Model -> Element (Observer)
    if (!this.#push && !this.#once) {
      // Subscribe to pub/sub
      crosstownBus.hopOn(this.#busKey, this.#updateSubscribers);
      this.log?.('#addListeners() : subscribe', this.#logProps());

      // If model is an html element
      if (this.#model.addEventListener) {
        this.#model.addEventListener(this.#modelEvent, event => {
          if (this.#isUpdatingModel) return;

          const path = event.composedPath();
          if (event.target === this.#bound || path.includes(this.#bound)) {
            return;
          }

          // Ignore events that bubbled up from another <a-bind> bound to the same model
          // (that <a-bind> will update the model and notify siblings via crosstownBus).
          const modelIdx = path.indexOf(this.#model);
          for (let i = 0; i < modelIdx; i++) {
            const node = path[i];
            if (node?.localName === 'a-bind' && node.model === this.#model) {
              return;
            }
          }

          const prop = this.#prop || this.#attr;
          const value = this.#getPropertyValue(this.#model, prop);
          this.applyUpdate(this.#bound, this.#elemProp, value);
        }, { signal: this.#abortController.signal });

        this.log?.('#addListeners()', this.#logProps({elem: this.#model, event: this.#modelEvent}));
      }
    }
  }

  /**
   * Attaches a Logger instance for debugging.
   * @private
   * @returns {Promise<Function>} A logging function wrapper.
   */
  async #attachLogger() {
    const publicProps = [];
    for (const prop of ABind.observedAttributes) {
      publicProps.push(prop.replace(/-./g, x => x[1].toUpperCase()));
    }
    publicProps.push('modelValue');
    publicProps.push('boundValue');

    try {
      const logger = new Logger(this, publicProps);
      return (label, obj) => {
        logger.log(label, obj);
      };
    } catch (error) {
      console.warn('a-bind.attachLogger() Failed', error);
    }
  }

  /**
   * Determines if a specific HTML element can accept child nodes.
   * Used to pause MutationObservers during updates.
   *
   * @private
   * @param {HTMLElement} elem - The element to check.
   * @returns {boolean} True if the element is not a void element.
   */
  #canHaveChildren(elem) {
    // Text nodes and Comments cannot have children
    if (elem.nodeType !== Node.ELEMENT_NODE) return false;

    const voidElements = [
      'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
      'link', 'meta', 'param', 'source', 'track', 'wbr'
    ];
    return !voidElements.includes(elem.localName);
  }

  /**
   * Executes a specific function defined on the model when an event occurs.
   * Used when the 'func' attribute is present.
   *
   * @private
   * @param {Event} event - The DOM event triggered.
   */
  #executeFunction(event) {
    if (!this.#func) return;
    let context;
    try {
      const parts = PathResolver.getParts(this.#func);
      const fnName = parts.pop();
      if (parts.length > 0) {
        const contextPath = parts.join('.');
        context = this.#getPropertyValue(this.#model, contextPath);
      } else {
        context = this.#model;
        if (typeof context[fnName] !== 'function') {
          console.warn(`${fnName}() not found in model. Execution blocked.`);
        }
      }

      if (context && typeof context[fnName] === 'function') {
        context[fnName].call(context, event, this.#bound, this.#model);
      } else {
        console.warn(`a-bind: Function ${this.#func} not found.`);
      }
    } catch (error) {
      console.error('a-bind: executeFunction()', error);
    }

    this.log?.('#executeFunction()', this.#logProps({event}));
  }

  /**
   * Locates the valid child element to bind to.
   * Drills down through templates or nested <a-bind> elements to find the real target.
   *
   * @private
   * @returns {HTMLElement|null} The target element.
   */
  #getBoundElement() {
    const findTarget = (root) => {
      let child = root.firstElementChild;

      while (child) {
        // Skip templates
        if (child.localName === 'template') {
          child = child.nextElementSibling;
          continue;
        }

        // If it is another a-bind, drill down to find the real element.
        if (child.localName === 'a-bind') {
          const deepTarget = findTarget(child);
          // If the nested bind has a target, return it.
          // If not, keep looking at siblings.
          if (deepTarget) return deepTarget;
        }
        // If it is NOT an a-bind, it is our target
        else {
          return child;
        }

        child = child.nextElementSibling;
      }

      return null;
    };

    const element = findTarget(this);
    this.log?.('#getBoundElement()', this.#logProps({element: element}));
    return element;
  }

  /**
   * Safe getter for nested object properties (e.g. user.name).
   *
   * @private
   * @param {object} obj - The source object.
   * @param {string} path - The dot-notation path.
   * @returns {any} The resolved value.
   */
  #getPropertyValue(obj, path) {
    this.log?.('#getPropertyValue()', this.#logProps({obj, path}));
    const value = PathResolver.getValue(obj, path);
    return (value !== undefined) ? value : obj?.getAttribute?.(path);
  }

  /**
   * Handles logic for Radio and Checkbox 'checked' state updates.
   * Supports boolean toggles, array mutations, and W3C-equivalent formatted values.
   *
   * @private
   * @param {HTMLInputElement} target - The checkbox or radio input.
   * @param {any} value - The value from the model.
   */
  #handleBooleanUpdate(target, value) {
    const modelValue = this.#parsedValue(value, target);
    let comparisonValue;

    if (this.#elemProp === 'checked') {
      comparisonValue = target.hasAttribute('value')
        ? this.#parsedValue(target.getAttribute('value'), target)
        : true;
    } else {
      comparisonValue = (this.#elemProp in target)
        ? target[this.#elemProp]
        : target.getAttribute(this.#elemProp);
      comparisonValue = this.#parsedValue(comparisonValue, target);
    }

    // Support Array matching for Multi-Select Checkboxes
    if (Array.isArray(modelValue) && target.type === 'checkbox') {
      target.checked = modelValue.some(item => this.#valuesMatch(item, comparisonValue));
    } else if (
      typeof modelValue === 'boolean' &&
      target.type === 'checkbox' &&
      (!target.hasAttribute('value') || this.#tryParseBoolean(comparisonValue) === undefined)
    ) {
      // Support strict Boolean binding when checkbox has no explicit boolean 'value' attribute
      target.checked = modelValue;
    } else {
      target.checked = this.#valuesMatch(modelValue, comparisonValue);
    }

    this.log?.('#handleBooleanUpdate()', this.#logProps({target, value}));
  }

  /**
   * Handles DOM mutations (children added/removed).
   * Re-syncs the model value to the view if the bound element changes.
   * @private
   */
  #handleMutation() {
    if (!this.isConnected) return;

    // wait for child
    if (!this.#bound && this.firstElementChild) {
      this.#observer.disconnect();
      this.#init();
      return;
    }

    // DOM change. re-sync model -> view
    if (this.#bound && this.#model) {
      // stop watching temporarily to prevent infinite loops
      this.#observer.disconnect();
      try {
        const prop = this.#prop || this.#attr;
        const val = this.#getPropertyValue(this.#model, prop);

        // re-apply model value to DOM
        this.applyUpdate(this.#bound, this.#elemProp, val);
      } finally {
        // start watching again
        if (this.#canHaveChildren(this.#bound)) {
          this.#observer.observe(this.#bound, { childList: true });
        }
      }
    }
  }

  /**
   * Handles updates for nested paths on the DOM element (e.g., style.color, dataset.config).
   *
   * @private
   * @param {HTMLElement} target - The target element.
   * @param {string} name - The nested path string.
   * @param {any} value - The value to set.
   */
  #handleNestedUpdate(target, name, value) {
    this.log?.('#handleNestedUpdate()', this.#logProps({target, name, value}));
    const parts = PathResolver.getParts(name);
    if (PathResolver.isUnsafe(parts)) {
      console.warn(`a-bind: Blocked attempt to modify unsafe path "${name}"`);
      return;
    }

    const lastProp = parts.pop();
    let current = target;

    for (const part of parts) {
      if (current[part] === undefined || current[part] === null) {
        // ONLY fallback to setAttribute if we aren't dealing with styles.
        if (!name.startsWith('style.') && typeof target.setAttribute === 'function') {
          target.setAttribute(name, this.#serializeValue(value));
        }
        return;
      }

      current = current[part];
    }

    try {
      if (current instanceof CSSStyleDeclaration) {
        // if it has a dash use setProperty, otherwise set the property directly.
        if (lastProp.includes('-')) {
          current.setProperty(lastProp, value);
        } else {
          current[lastProp] = value;
        }
      } else if (typeof DOMStringMap !== 'undefined' && current instanceof DOMStringMap) {
        current[lastProp] = this.#serializeValue(this.#parsedValue(value, target));
      } else {
        current[lastProp] = this.#parsedValue(value, target);
      }
    } catch (error) {
      console.warn(`a-bind: Failed to set nested property "${name}"`, error);
    }
  }

  /**
   * Main initialization logic.
   * Resolves the model, target, group, and sets up subscribers.
   * @private
   * @returns {Promise<void>}
   */
  async #init() {
    const gen = this.#initIdx;
    if (this.#shouldBail(gen)) return;
    if (this.debug && !this.log) this.log = await this.#attachLogger();
    this.log?.('#init()', this.#logProps());

    // Attempt to resolve model. This will wait (via Loader) if the model is pending.
    const modelReady = await this.#resolveModel(gen);

    if (!modelReady) return;
    if (this.#shouldBail(gen)) return;

    if (!this.#resolveGroup()) return;

    // resolveGroup() might trigger a model setter which triggers reinit().
    // If that happened, initIdx has changed. bail to prevent duplicate listeners/errors.
    if (this.#shouldBail(gen)) return;

    this.#abortController = new AbortController();

    if (!this.bound && this.#target) {
      this.bound = await this.#resolveTarget(this.#target);
    } else {
      this.bound = this.#getBoundElement();
    }

    const prop = this.#prop || this.#attr;
    this.#busKey = Bus.getKey(this.#model, prop);
    this.#updateSubscribers = this.#updateBound.bind(this);

    this.#syncView();
    this.#addListeners();
  }

  /**
   * Deeply compares two parsed JSON structures, ignoring object key order.
   *
   * @private
   * @param {any} a
   * @param {any} b
   * @returns {boolean}
   */
  #jsonEqual(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;

    return keysA.every(key => Object.hasOwn(b, key) && this.#jsonEqual(a[key], b[key]));
  }

  #logProps(method_args = {}) {
    return {
      method_args,
      bound: this.#bound,
      busKey: this.#busKey,
      group: this.#group,
      initIdx: this.#initIdx,
      isConnected: this.#isConnected,
      model: this.#model,
    };
  }

  /**
   * Parses and coerces values based on the target element type.
   * Converts trimmed, case-insensitive 'true'/'false' to booleans for checkboxes/radios.
   *
   * @private
   * @param {any} value - The raw value.
   * @param {HTMLElement} target - The target element.
   * @returns {any} The parsed value.
   */
  #parsedValue(value, target) {
    if (target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio')) {
      const boolVal = this.#tryParseBoolean(value);
      if (boolVal !== undefined) value = boolVal;
    }
    if (value === null || value === undefined) value = '';
    this.log?.('#parsedValue()', this.#logProps({value, target}));
    return value;
  }

  /**
   * Tears down existing bindings and re-runs initialization.
   * Used when critical attributes (like model or prop) change.
   * @private
   */
  async #reinit() {
    this.log?.('#reinit()', this.#logProps());
    this.#initIdx++;
    this.#teardown();
    await this.#init();
  }

  /**
   * Checks for a parent <a-bindgroup> and registers this element with it.
   *
   * @private
   * @returns {boolean} False if waiting for group data, True otherwise.
   */
  #resolveGroup() {
    this.#group = this.closest('a-bindgroup');

    if (this.#group) {
      this.#group.register(this);
    }

    if (
      this.#group &&
      (!this.#model ||
        (!this.#prop && !this.#attr && !this.#func)
      )
    ) {
      this.log?.('#resolveGroup(): Waiting for group to provide model or property', this.#logProps());
      return false;
    }

    this.log?.('#resolveGroup()', this.#logProps());
    return true;
  }

  /**
   * Resolves the model object using the Loader.
   * Handles 'this', string keys, and deferred loading.
   *
   * @private
   * @param {number} idx - The generation index for race condition checking.
   * @returns {Promise<boolean>} True if model resolved, false if failed.
   */
  async #resolveModel(idx) {
    if (this.#model && !this.#modelKey) {
      this.#modelKey = Object.getPrototypeOf(this.#model).constructor.name;
      this.log?.('#resolveModel()', this.#logProps({idx}));
      return true;
    }

    if (!this.#modelKey) return true; // Deferred to ABindgroup or ARepeat

    // If bindings are in a custom element's shadow dom
    if (this.#modelKey === 'this') {
      this.#model = await loader.load(this.getRootNode().host, this);
      this.#modelKey = Object.getPrototypeOf(this.#model).constructor.name;
      this.log?.('#resolveModel()', this.#logProps({idx}));
      return true;
    }

    try {
      if (!this.#model) this.#model = await loader.load(this.#modelKey, this);
      this.log?.('#resolveModel()', this.#logProps({idx}));
      return true;
    } catch (error) {
      console.error(`a-bind: Failed to load model "${this.#modelKey}"`, error, this);
      return false;
    }
  }

  /**
   * Resolves a custom target selector using the Loader.
   *
   * @private
   * @param {string} selector - The selector string.
   * @returns {Promise<HTMLElement>} The resolved element.
   */
  async #resolveTarget(selector) {
    this.log?.('#resolveTarget()', this.#logProps({selector}));
    try {
      return await loader.load(selector, this);
    } catch (error) {
      console.error(`a-bind: Failed to load target element. ${this.target}`, this, error);
      return;
    }
  }

  /**
   * Serializes Objects, Arrays, and Maps to JSON for string-only DOM targets
   * (attributes, dataset, textContent, native string properties).
   *
   * @private
   * @param {any} value
   * @returns {any}
   */
  #serializeValue(value) {
    if (value instanceof Map) return JSON.stringify([...value]);
    if (value !== null && typeof value === 'object') return JSON.stringify(value);
    return value;
  }

  /**
   * Checks if initialization should abort due to race conditions or disconnection.
   *
   * @private
   * @param {number} idx - The generation index at the start of the async process.
   * @returns {boolean} True if the process should stop.
   */
  #shouldBail(idx) {
    return (this.#initIdx !== idx || !this.#isConnected);
  }

  /**
   * Pushes the current Model value to the DOM (View).
   * @private
   */
  #syncView() {
    if (this.#push) return;
    const value = (this.#prop) ?
      this.#getPropertyValue(this.#model, this.#prop) :
      this.#model.getAttribute?.(this.#attr);

    if (value !== undefined) {
      try {
        this.applyUpdate(this.#bound, this.#elemProp, value);
      } catch (error) {
        console.error('a-bind.syncView(): Failed', error, this);
      }
    }

    // Observe content changes made after initial parse
    if (this.#canHaveChildren(this.#bound)) {
      this.#observer.disconnect();
      this.#observer.observe(this.#bound, { childList: true });
    }

    this.log?.('#syncView()', this.#logProps());
  }

  /**
   * Cleans up subscriptions, abort controllers, and pending scheduler tasks.
   * @private
   */
  #teardown() {
    crosstownBus.hopOff(this.#busKey, this.#updateSubscribers);

    if (this.#abortController) {
      this.#abortController.abort();
      this.#abortController = null;
    }

    if (this.#inputTimer) {
      clearTimeout(this.#inputTimer);
      this.#inputTimer = null;
    }

    this.#updateManager.cancel(this);
    if (this.#busKey) {
      this.#updateManager.cancel(`abind-update::${this.#busKey}`);
    }
    this.log?.('#teardown()', this.#logProps());
  }

  /**
   * Parses boolean literals ("true"/"false") ignoring surrounding whitespace and case.
   *
   * @private
   * @param {any} value
   * @returns {boolean|undefined}
   */
  #tryParseBoolean(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
    return undefined;
  }

  /**
   * Normalizes objects/Maps or parses JSON object/array strings (with any valid
   * HTML whitespace, newlines, or tabs). Returns undefined otherwise.
   *
   * @private
   * @param {any} value
   * @returns {object|Array|undefined}
   */
  #tryParseJson(value) {
    if (value !== null && typeof value === 'object') {
      return value instanceof Map ? [...value] : value;
    }
    if (typeof value !== 'string') return undefined;

    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return undefined;

    try {
      return JSON.parse(trimmed);
    } catch {
      return undefined;
    }
  }

  /**
   * Parses W3C-valid floating-point numeric values (e.g., ".5", "0.50", " +2 ", "-1e2")
   * while preserving zero-padded string identifiers (e.g., "007") as non-numeric.
   *
   * @private
   * @param {any} value
   * @returns {number|undefined}
   */
  #tryParseNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value !== 'string') return undefined;

    const trimmed = value.trim();
    if (!trimmed || /^[+-]?0\d/.test(trimmed)) return undefined;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) return undefined;

    const num = Number(trimmed);
    return Number.isFinite(num) ? num : undefined;
  }

  /**
   * Callback for Bus subscriptions.
   * Schedules a DOM update via the UpdateManager.
   *
   * @private
   * @param {any} value - The new value from the Bus.
   */
  #updateBound(value) {
    if (this.#isUpdatingModel) return;
    this.log?.('#updateBound()', this.#logProps({value}));
    this.#updateManager.defer(this, value, (val) => {
      this.applyUpdate(this.#bound, this.#elemProp, val);
    }, this);
  }

  /**
   * Handles View -> Model updates (e.g., input events).
   * Parses values, handles throttling, and announces changes to the Bus.
   *
   * @private
   * @param {any} value - The value from the DOM element.
   * @param {Event} event - The triggering event.
   */
  #updateModel(value, event) {
    const prop = this.#prop || this.#attr;

    // Extract radio identity 'value' before JSON parsing
    const isRadio = this.#bound instanceof HTMLInputElement && this.#bound.type === 'radio';
    if (isRadio && this.#elemProp === 'checked' && this.#bound.hasAttribute('value')) {
      value = this.#bound.value;
    }

    // Auto-convert strings that are valid JSON objects or arrays
    if (typeof value === 'string') {
      const parsedJson = this.#tryParseJson(value);
      if (parsedJson !== undefined) value = parsedJson;
    }

    // Use key for Scheduler to ensure batching works
    // For functions, use 'this' to prevent batching different elements calling different functions
    const taskKey = this.#func ? this : `abind-update::${this.#busKey}`;

    const doUpdate = (newValue) => {
      if (this.#func) return this.#executeFunction(event);

      const currentValue = this.#getPropertyValue(this.#model, prop);
      const parsedNew = this.#parsedValue(newValue, this.#bound);
      const parsedCurrent = this.#parsedValue(currentValue, this.#bound);
      const jsonNew = this.#tryParseJson(parsedNew);
      const jsonCurrent = this.#tryParseJson(parsedCurrent);

      const hasChanged = (jsonNew !== undefined && jsonCurrent !== undefined)
        ? !this.#jsonEqual(jsonNew, jsonCurrent)
        : parsedNew !== parsedCurrent;

      if (hasChanged && newValue !== undefined) {
        this.#isUpdatingModel = true;
        try {
          this.applyUpdate(this.#model, prop, newValue);
          const updatedValue = this.#getPropertyValue(this.#model, prop);
          crosstownBus.announce(this.#busKey, updatedValue !== undefined ? updatedValue : newValue);
        } finally {
          this.#isUpdatingModel = false;
        }
      }
    };

    if (this.#throttle > 0) {
      if (this.#inputTimer) clearTimeout(this.#inputTimer);
      this.#inputTimer = setTimeout(() => {
        this.#updateManager.defer(taskKey, value, doUpdate);
        this.#inputTimer = null;
        console.log('throttled', this.#throttle);
      }, this.#throttle);
    } else {
      this.#updateManager.defer(taskKey, value, doUpdate, this);
    }

    this.log?.('#updateModel()', this.#logProps({value, event}));
  }

  /**
   * Compares a model value against a DOM option/attribute value using
   * W3C-equivalent formatting rules (boolean, JSON, numeric, trimmed string).
   *
   * @private
   * @param {any} a
   * @param {any} b
   * @param {{ trimStrings?: boolean }} [options]
   * @returns {boolean}
   */
  #valuesMatch(a, b, { trimStrings = true } = {}) {
    if (a === b) return true;
    if (a == null || b == null) return false;

    const boolA = this.#tryParseBoolean(a);
    const boolB = this.#tryParseBoolean(b);
    if (boolA !== undefined && boolB !== undefined) return boolA === boolB;

    const jsonA = this.#tryParseJson(a);
    const jsonB = this.#tryParseJson(b);
    if (jsonA !== undefined && jsonB !== undefined) return this.#jsonEqual(jsonA, jsonB);

    const numA = this.#tryParseNumber(a);
    const numB = this.#tryParseNumber(b);
    if (numA !== undefined && numB !== undefined) return numA === numB;

    if (
      trimStrings &&
      (typeof a === 'string' || typeof a === 'number') &&
      (typeof b === 'string' || typeof b === 'number')
    ) {
      return String(a).trim() === String(b).trim();
    }

    return false;
  }

  // -- Getters / Setters --

  /**
   * Checks if debug mode is enabled.
   * @returns {boolean}
   */
  get debug() { return this.hasAttribute('debug') }
  set debug(value) { this.toggleAttribute('debug', true); }

  /**
   * Returns the shared Bus instance.
   * @returns {Bus}
   */
  get bus() { return crosstownBus }

  /**
   * Returns the computed unique key for the Bus subscription.
   * @returns {string}
   */
  get busKey() { return this.#busKey }

  /**
   * Returns the model's property name or attribute name being bound.
   * @returns {string}
   */
  get property() { return this.#prop || this.#attr }
  get boundValue() { return PathResolver.getValue(this.bound, this.elemProp) }
  get modelValue() { return PathResolver.getValue(this.model, this.property) }

  /**
   * Gets or sets the actual DOM element being bound.
   * @type {HTMLElement}
   */
  get bound() { return this.#bound }
  set bound(value) {
    if (value instanceof HTMLElement) {
      this.#bound = value;
    } else {
      console.error('a-bind: Bound element must be HTML element', value, this);
    }
  }

  /**
   * Gets the model key string (attribute value).
   * Sets the 'model' attribute.
   * @type {string}
   */
  get modelKey() { return this.#modelKey }
  set modelKey(value) { this.setAttribute('model', value); }

  /**
   * Gets/Sets the 'elem-prop' attribute.
   * Defines which property on the DOM element to bind to (e.g., 'value', 'checked').
   * @type {string}
   */
  get elemProp() { return this.#elemProp }
  set elemProp(value) { this.setAttribute('elem-prop', value); }

  /**
   * Gets/Sets the 'event' attribute.
   * Defines which DOM event triggers a model update (default: 'input').
   * @type {string}
   */
  get event() { return this.#event }
  set event(value) { this.setAttribute('event', value); }

  /**
   * Gets/Sets the 'func' attribute.
   * If set, this function is called instead of updating a property.
   * @type {string}
   */
  get func() { return this.#func }
  set func(value) { this.setAttribute('func', value); }

  /**
   * Gets or sets the Model object.
   * If a string is passed, it sets the attribute. If an object is passed, it sets the internal instance.
   * @type {object|string}
   */
  get model() { return this.#model }
  set model(value) {
    if (typeof value === 'function' || typeof value === 'object' && value !== null) {
      this.#model = value;
      if (this.#isConnected) this.#reinit();
    } else {
      this.setAttribute('model', value);
    }
  }

  /**
   * Gets/Sets the 'attr' attribute.
   * Used when binding to a model that is also an HTML element (attribute binding).
   * @type {string}
   */
  get attr() { return this.#attr }
  set attr(value) { this.setAttribute('attr', value); }

  /**
   * Gets/Sets the 'once' attribute.
   * If true, binding is one-time only (no listeners).
   * @type {boolean}
   */
  get once() { return this.#once }
  set once(value) { this.toggleAttribute('once', value !== false); }

  /**
   * Gets/Sets the 'prop' attribute.
   * The property name on the model object.
   * @type {string}
   */
  get prop() { return this.#prop }
  set prop(value) { this.setAttribute('prop', value); }

  /**
   * Gets/Sets the 'pull' attribute.
   * If true, data only flows Model -> View (one-way).
   * @type {boolean}
   */
  get pull() { return this.#pull }
  set pull(value) { this.toggleAttribute('pull', value !== false); }

  /**
   * Gets/Sets the 'push' attribute.
   * If true, data only flows View -> Model (one-way).
   * @type {boolean}
   */
  get push() { return this.#push }
  set push(value) { this.toggleAttribute('push', value !== false); }

  /**
   * Gets/Sets the 'throttle' attribute.
   * Time in milliseconds to debounce/throttle input events.
   * @type {number}
   */
  get throttle() { return this.#throttle }
  set throttle(value) { this.setAttribute('throttle', parseInt(value) || 0); }

  /**
   * Gets/Sets the 'target' attribute.
   * A CSS selector to find the element to bind to (if not a direct child).
   * @type {string}
   */
  get target() { return this.#target }
  set target(value) { this.setAttribute('target', value); }
}

globalThis[Symbol.for('abind.update')] = ABind.update;

if (!customElements.get('a-bind')) customElements.define('a-bind', ABind);
