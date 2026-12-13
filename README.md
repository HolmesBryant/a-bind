# a-bind.js

**Data-binding and templating for Custom Elements and ESM Modules.**

a-bind is a lightweight, zero-dependency Web Component library that adds data binding to any HTML application. It bridges the gap between your DOM and your data models (ES Modules, global objects, Custom Elements or other DOM elements).

Demo: [https://holmesbryant.github.io/a-bind/](https://holmesbryant.github.io/a-bind/)

<nav part="toc">

## Table of Contents

- [Features](#features)
- [Why Use ABind?](#why-use-abind)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [The a-bind Element](#the-a-bind-element)
  - [Attributes](#attributes)
  - [Reactivity](#reactivity-important)
  - [Basic Two-Way Binding](#basic-two-way-binding)
  - [Binding to different Element Attributes/Properties](#binding-to-different-element-attributesproperties)
  - [Element to Element Binding](#element-to-element-binding)
  - [One Way (pull) Binding](#one-way-pull-binding)
  - [One Way (push) Binding](#one-way-push-binding)
  - [Event Handling](#event-handling)
  - [Executing Functions](#executing-functions)
  - [Boolean Values & Text Output](#boolean-values--text-output)
  - [CSS Styles](#css-styles)
- [Using the throttle attribute](#using-the-throttle-attribute)
- [The a-bindgroup Element](#the-a-bindgroup-element)
- [The a-repeat Element](#the-a-repeat-element)
- [Strategies for Loading Models](#strategies-for-loading-models)
- [Debugging](#debugging)
- [Examples](#examples-1)
  - [Text (and similar) Input](#text-and-similar-input)
  - [Checkbox (boolean)](#checkbox-boolean)
  - [Checkbox (with value)](#checkbox-with-value)
  - [Checkboxes (bound to array)](#checkboxes-bound-to-array)
  - [Radio Inputs](#radio-inputs)
  - [Select Input](#select-input)
  - [Select (Multiple) Input](#select-multiple-input)
  - [Color Input](#color-input)
  - [Buttons](#buttons)
- [Synchronizing Multiple Model Instances](#synchronizing-multiple-model-instances)
- [Edge Cases](#edge-cases)
- [Change Log](#change-log)

</nav>

## Features

- **Zero Build Step:** Works directly in the browser via native ES Modules.

- **Modes:** Two-way (default), One-way (push/pull), and One-time (once).

- **Targets:** Binds to properties, attributes, CSS styles, or event handlers.

- **Loading:** Can resolve models via ESM imports (`mod:`), DOM IDs (`dom:`), or by (string) key defined with loader.define('key', model).

- **Performance:** Uses `requestAnimationFrame` batching via a Scheduler to prevent layout thrashing.

- **Lists:** `<a-repeat>` provides efficient template rendering for arrays.

- **Scoping:** `<a-bindgroup>` allows for clean, nested model scoping.

- **Debugging:** Built-in logger for tracking state changes.

<section part="fluff">

## Why Use ABind?

Unlike most reactive frameworks, data binders, and template engines The **ABind** suite does not require a build pipeline or framework-specific syntax. Nor does it wrap your data in opaque Proxies or re-render entire DOM subtrees from strings.

**ABind** (`<a-bind>`, `<a-bindgroup>`, `<a-repeat>`) takes a standards-first approach, using declarative HTML Custom Elements in a single zero-dependency ES module.

---

### Zero Build Step & Zero Framework Lock-In

- **Drop-in ES Module:** Import `a-bind.js` directly in the browser—no compilers, JSX, transpilers, or CLI tooling required.

- **Native Custom Elements:** Works seamlessly alongside plain HTML, server-rendered markup, and any existing Web Component or library.

- **Shadow DOM Ready:** First-class support for `model="this"` / `scope="this"` inside custom elements and Shadow DOM piercing selectors (`>>>`).

### Plain Objects Without Proxy Magic

- **Non-Invasive Tracking:** Unlike Proxy-based reactive systems that wrap or mutate your objects, `Bus` tracks object identity externally via a `WeakMap`. Your models remain plain JavaScript objects, class instances, ESM modules, or even other HTML elements.

- **Explicit, Predictable Updates:** Trigger updates anywhere—even outside components—with `ABind.update(model, 'prop', value)`, batched automatically via `requestAnimationFrame` (`scheduler`) using a last-write-wins strategy.

### Surgical DOM Updates (Unlike String Template Engines)

- **Pre-Compiled Paths:** String template engines (like Handlebars or Mustache) re-render HTML strings and destroy element state, focus, and event listeners. `<a-repeat>` walks a `<template>` (or its own implicit child markup) **once** to compile exact node paths, then updates only the bound text nodes and attributes.

- **Keyed & Optimized Rendering:** Supports keyed node reconciliation (`key="id"`), in-place updates, `append` mode, and rendering into external containers (`target="#list"`).
- **Caret & Focus Protection:** Avoids clobbering active `contentEditable` elements while the user is typing.

### Declarative Data-Flow!

Instead of writing boilerplate event handlers and serialization glue, `ABind` handles common web-platform pain points declaratively:

- **Directional Control:** `pull` (Model → View), `push` (View → Model), `once` (one-time sync), `throttle="300"` (built-in debouncing/throttling), and `func="handleSubmit"` (method invocation).

- **Rich Bindings:** Bind to element properties (`elem-prop`), HTML attributes (`$disabled`), CSS custom properties (`--theme-color`), nested paths (`style.backgroundColor`, `dataset.state`), or even attributes on another HTML element (`attr`).

- **Smart Form Controls:** Built-in handling for `<select multiple>`, checkbox groups bound to arrays, boolean checkboxes, radios, JSON serialization, and W3C-tolerant value matching.

- **Shared Context:** `<a-bindgroup>` eliminates repetitive `model`, `prop`, and `attr` declarations across nested `<a-bind>` and `<a-repeat>` elements.

### Built-In Async Race-Condition Handling (`Loader`)

In modular apps, HTML often renders before JavaScript modules or async data finish loading. `Loader` resolves resources by key, `mod:` dynamic ESM import, `dom:` selector, or global namespace—and automatically waits for `loader.define(key, model)` so script execution order never breaks your bindings.

### Secure by Default

- **Prototype Pollution Protection:** `PathResolver` explicitly blocks `__proto__`, `constructor`, and `prototype` paths.

- **XSS Hardening in Templates:** `<a-repeat>` blocks interpolation into inline `on*` event handler attributes and enforces an explicit URL protocol allowlist (`http:`, `https:`, `mailto:`, `tel:`, `ftp:`).

---

### How ABind Compares
- **vs. Full Reactive Frameworks (React, Vue, Svelte):** No build step, no Virtual DOM, no framework runtime dependencies, and no Signals/Refs/Proxies required—just plain objects and native HTML elements.
- **vs. String Template Engines (Handlebars, Mustache):** Updates only the exact bound DOM nodes instead of replacing HTML strings, while adding built-in two-way form binding (`<a-bind>`) and async model resolution (`Loader`).

### When to Choose ABind
Choose **ABind** when you want lightweight, HTML-native reactivity for Web Components, static or server-rendered sites, dashboards, or micro-frontends without adopting a heavy framework or build pipeline. (If you need full client-side routing, SSR hydration, or massive SPA state orchestration, a full-stack framework may still be a better fit.)

</section>

## Installation

Import the library into your project.

```html
<script type="module" src="path/to/a-bind.min.js"></script>
```
## Quick Start


### Using a DOM Element as the model

```html
<custom-element id="my-ce">
  foo = 'foo';
  ...
</custom-element>

<!-- Binds the input value to the 'foo' property of #my-ce -->
<a-bind model="dom:#my-ce" prop="foo">
  <input>
</a-bind>
```

If you are binding data inside the shadow DOM of a custom element, use "this" as the model.

```javascript
export class CustomElement extends HTMLElement {
  foo = 'foo';

  static template = document.createElement('template');

  static {
    this.template.innerHTML = `
      <a-bind model="this" prop="foo">
        <input>
      </a-bind>
    `;
  }

  ....
}
```

#### Piercing Shadow DOM (`>>>`)

Use the `>>>` combinator inside `dom:` selectors to reach elements inside one or more **open** Shadow DOMs (`mode: 'open'`). Each `>>>` crosses a shadow boundary—querying the host element on the left, entering its `shadowRoot`, and querying the selector on the right.

```html
<my-app></my-app>

<!-- Binds to the 'username' property on #user-profile inside <my-app>'s shadowRoot -->
<a-bind model="dom:my-app >>> #user-profile" prop="username">
  <input>
</a-bind>
```

You can chain `>>>` across multiple nested shadow roots, and use it anywhere a DOM selector is supported (model, target, or `<a-repeat>`'s target, template, and scope):

```html
<my-dashboard id="dash"></my-dashboard>

<!-- Targets .badge inside <status-card>'s shadowRoot, inside #dash's shadowRoot -->
<a-bind
  model="mod:./myModel.js"
  prop="status"
  elem-prop="textContent"
  target="dom:#dash >>> status-card >>> .badge">
</a-bind>

<!-- Populates a list inside a custom element's shadowRoot -->
<a-repeat
  model="mod:./myModel.js"
  prop="items"
  target="dom:#dash >>> ul.items">
  <template>
    <li>{{label}}</li>
  </template>
</a-repeat>
```

**Notes:**

- Always use the dom: prefix (especially if the selector only uses tag names like my-app >>> input without #, ., or /) so the Loader treats it as a DOM selector rather than a loader.define() key.

- Open Shadow DOM only: Every intermediate host element must use attachShadow({ mode: 'open' }). Closed shadow roots cannot be queried.

- Async & Custom Element aware: The Loader polls up to loader.timeout (default 2000ms) for hosts, shadow roots, and target elements to render, and waits for custom elements to finish defining before binding.

- Upfront validation: All selector segments are validated immediately; any syntax error throws a Loader: Invalid selector error.

### Using an ES Module as the model

#### Using an importmap

When using an importmap, the specifier URL must start with `./`, `../` or '/'

**Note** File paths are relative to the `a-bind.js` (or `a-bind.min.js`) script location.

```html
<head>
  <script type="importmap">
    {
      "imports": {
          "myModel": "./path/to/MyModel.js"
      }
    }
  </script>
</head>
<body>
  <a-bind model="mod:myModel" prop="foo">
    <input>
  </a-bind>
</body>
```

#### Load a file path

```html
<a-bind
  model="mod:./path/to/model.js"
  prop="foo">
  ...
</a-bind>
```

#### Using loader.define()

```javascript
// inside App.js or <script type="module">

import { loader } from './a-bind.min.js';

function App() {
  this.foo = 'foo';
}

loader.define('app', new App());
```

```html
<!-- page.html -->

<!-- Do not prefix the model name with 'mod' -->
<a-bind model="app" prop="foo">
  ...
</a-bind>
```

## The a-bind Element

The core element that creates a link between a data source (Model) and a DOM element. It expects a single child element, or it can target a specific element via the target attribute.

### Attributes

- **model**
  - default: null
  - The key to resolve the data. Can be a CSS selector (`model="dom:#id"` or `model="dom:#host >>> .child"` to pierce Shadow DOM), a Module URL (`model="mod:./file.js"`) or a (string) key defined via loader.define('key', model) e.g. `model="key"`

- **prop**
  - default: null
  - The property inside the model (e.g., name or user.address.city).

- **attr**
  - default: null
  - Alternate to prop. Used if the model is an HTML Element and you want to bind to an attribute instead of a property.

- **elem-prop**
  - default: value
  - The property on the bound DOM element to update (e.g., value, textContent, checked, style.color).

- **event**
  - default: input
  - The DOM event that triggers a model update.

- **func**
  - default: null
  - The name of a function in the model. ABind will invoke this function and pass the Event object, the bound element, and the model.

- **target**
  - default: null
  - A CSS selector to find the element to bind to.  (supports `>>>` for piercing Shadow DOM, e.g. `dom:#my-host >>> input`). If omitted, binds to the first child.

- **throttle**
  - default: 0
  - Time in ms to debounce model updates.

- **pull**
  - default: false
  - If present, only reads **FROM the MODEL** (One-way: MODEL -> DOM).

- **push**
  - default: false
  - If present, only writes **TO the MODEL** (One-way: DOM -> MODEL).

- **once**
  - default: false
  - Update the DOM once on load, then stop listening but continue to update the model (unless pull is present)

- **debug**
  - default: false
  - Enables verbose console logging for this binding.

### Reactivity (Important)

Because a-bind uses a "non-intrusive" approach (it doesn't use Proxies to wrap your original objects), standard javascript assignments (e.g., myModel.message = 'New') will not automatically trigger the UI to update.

You must notify the view of changes made via javascript using the update helper. There are a few ways to do this:

**Note:** UI interactions like typing in an input, automatically handle this internally (unless you transform the data type).

#### Direct Import (Standard)

Best for applications where you control the bundling and dependencies.

```javascript
import ABind from './path/to/a-bind.min.js';

const myModel = { count: 0 };

myModel.count = 5;

// Notify the view

ABind.update(myModel, 'count', 5);
```

#### Decoupled Access (For Independent Components/Libraries)

If you are building standalone custom elements or classes and don't want to hard-code an `import` dependency, use the globally exposed Symbol. This executes instantly if a-bind is loaded, and safely does nothing if it isn't.

```javascript
// Look up the symbol
const abindUpdate = Symbol.for('abind.update');

const myModel = { count: 0 };

myModel.count = 5;

// Notify the view (no imports required)
globalThis[abindUpdate]?.(myModel, 'count', 5);
```

#### Define Global Variable

You can also define a global variable for ABind.update ( not recommended ).

```html
<script type="module">
  import ABind from './path/to/abind.min.js';
  window.update = ABind.update;
</script>
```

Then announce updates when the model's property changes: `window.update(this, 'propertyName', value)`

### Basic Two-Way Binding

By default, a-bind provides two-way binding. Changes in the input update the model, and changes in the model update the input.

```html
  <!-- binds the 'foo' property on the model
  to the "value" (default) property on the input -->

  <a-bind model="mod:myModel" prop="foo">
    <input>
  </a-bind>
```

### Binding to different Element Attributes/Properties

You can bind to specific attributes or properties of the target element (like style, class, or custom attributes) using elem-prop.

```html
<!-- Binds myModel.color to the element's style.color -->

<a-bind
  model="mod:myModel"
  prop="color"
  elem-prop="style.color">

  <div>This text is colored</div>
</a-bind>
```

### Element to Element Binding

You can use a DOM element as the model to bind one element to another

```html
<!-- the bound element -->

<a-bind
  pull
  model="dom:#range-input"
  prop="value"
  elem-prop="textContent">

  <span></span>
</a-bind>

<!-- the model -->

<input id="range-input" type="range" max="100" value="50">
```

### One Way (pull) Binding

The "pull" attribute tells a-bind to pull updates from the model to the view, but don't update the model. This is good to reduce memory usage when you don't need two-way binding.

```html
<a-bind pull model="mod:myModel" prop="name">
  <output></output>
</a-bind>
```

### One Way (push) Binding

The "push" attribute tells a-bind to push updates from the view to the model, but don't update the view.

```html
<!-- if the push attribute were not present, a-bind would set the button's value to the value of myModel.foo -->

<a-bind
  push
  model="mod:myModel"
  prop="foo"
  event="click">

  <button value="Button Value">
    Change myModel.name to "New Name"
  </button>
</a-bind>
```

### Event Handling

By default a-bind listens for the 'input' event from bound elements, but you can change that to any valid event name used by addEventListener(). In order to change the observed event, use the "event" attribute. In the previous example, the binding which wraps the button has event="click". This tells a-bind to listen for the "click" event on the button.

### Executing Functions

You can execute a function on the model instead of setting a property by using the "func" attribute. A-bind will execute the defined function on your model, passing the Event object as the only argument.

```javascript
export class myModel {
  doSomething(event, boundElem, model) {
    console.log(event, boundElem, model) }
}
```

```html
<a-bind
  push
  model="mod:myModel"
  event="click"
  func="doSomething">

  <button value="foo">
    Do Something
  </button>
</a-bind>
```

### Boolean Values & Text Output

When binding to boolean values or non-input elements, you must specify the correct 'elem-prop'.

**Output Text:** Use elem-prop="textContent" (or innerHTML) to display values in spans, divs, etc.

**Checkboxes/Radios:** Use elem-prop="checked" to bind to the boolean state.

```html
<!-- Display a boolean as text -->

<a-bind
  pull
  model="mod:myModel"
  prop="isActive"
  elem-prop="textContent">

  <span></span>
</a-bind>

<!-- Bind a checkbox to the same boolean -->

<a-bind
  model="mod:myModel"
  prop="isActive"
  elem-prop="checked">

  <input type="checkbox">
</a-bind>
```

### CSS Styles

You can bind directly to CSS variables or style properties.

```html
<!-- bind an element's background color to a model property -->

<a-bind
  model="mod:myModel"
  prop="headerColor"
  elem-prop="style.backgroundColor">
  <header>
    This header's background is colored.
  </header>
</a-bind>

<!-- bind to a css variable on a custom element -->

<a-bind
  model="dom:#my-custom-element"
  prop="--header-color">

  <input type="color">
</a-bind>
```

## Using the throttle attribute

The 'throttle' attribute delays the View-to-Model update (or function execution) by a specified number of milliseconds. Technically, it behaves as a debounce. The update or function will only execute after the user stops interacting with the input for the specified duration.

**Why use it?**
It prevents performance bottlenecks and excessive network requests when a user is rapidly typing in text fields (e.g., search bars, auto-save forms).

### Examples

1. Delaying Model Updates (Auto-save)

The model's bio property will only update 1000ms (1 second) after the user stops typing.

```html
<!-- Updates 'user.bio' 1 second after typing stops -->
<a-bind
  model="user"
  prop="bio"
  throttle="1000">

  <textarea placeholder="Tell us about yourself...">
  </textarea>
</a-bind>
```

2. Delaying Function Execution (Search)

The fetchResults function will only run 500ms after the user pauses, preventing a flood of API calls on every single keystroke.

```html
<!-- Calls 'api.fetchResults(event)' 500ms after typing stops -->
<a-bind
  model="api"
  func="fetchResults"
  throttle="500">

  <input
    type="text"
    placeholder="Search...">
</a-bind>
```

## The a-bindgroup Element

To avoid adding the "model" attribute to several a-bind's which share the same model, wrap them all in a-bindgroup. You can also set a "prop" attribute here for html collections that reference the same model property. Nested groups respect scoping.

```html
<a-bindgroup model="mod:myModel">

  <!-- Inherits the model -->
  <a-bind prop="name">
    <input>
  </a-bind>

  <a-bind prop="surname">
    <input>
  </a-bind>
</a-bindgroup>

<!-- using the "prop" attribute -->

<a-bindgroup model="mod:myModel" prop="favColor">
  <a-bind>
    <input type="radio" name="fav-color" value="red">
  </a-bind>

  <a-bind>
    <input type="radio" name="fav-color" value="blue">
  </a-bind>

  <a-bind>
    <input type="radio" name="fav-color" value="green">
  </a-bind>
</a-bindgroup>
```

**Note on Nesting:** a-bindgroup uses smart scoping. A binder will only attach to its closest group, meaning you can nest groups without data leaking between them.

## The a-repeat Element

A DOM-based template engine for rendering lists.

### Attributes

- **model** The data source object (or module).

- **prop** The property on the model containing an Array to iterate over.

- **scope (Optional)** Fallback data source (e.g., "this", "mod:./store.js", or a loader.define() key) used when a {{token}} or nested `<a-repeat>` property is not found on the current item.

- **append (optional)** Adding the `append` attribute tells `<a-repeat>` to leave pre-existing static elements in the `target` intact and handle only its own generated items after them.

- **target (Optional)** CSS selector for the container element where items will be rendered. If no target, items are rendered inside the a-repeat element.

- **template (Optional)** CSS selector or loader key for an external `<template>` element.

- **key (Optional)** A property name in the (`a-repeat`) model holding unique values (e.g. id) to enable efficient DOM reordering.

### Populating Selects and Datalists

When the bound property is a simple array of primitives (e.g., ['foo', 'bar']), use {{item}} in the template.

```javascript
// myModel.js

export default {
    selected: 'foo',
    options: ['foo', 'bar']
}
```

```html
<!-- page.html -->

<a-bindgroup model="mod:./myModel.js">
  <!-- Bind the Select element's value -->
  <a-bind prop="selected">
    <select id="my-select"></select>
  </a-bind>

  <!-- Populate the options -->
  <a-repeat target="dom:#my-select" prop="options">
    <template>
      <option>{{item}}</option>
    </template>
  </a-repeat>
</a-bindgroup>
```

If you need both a value and a label for your options, you can do that too.

```javascript
// myModel.js

export default {
  selected = 'bar';

  options = [
    {value: 'foo', label: 'Foo!'},
    {value: 'bar', label: 'Bar!'}
  ];
}
```

```html
<!-- page.html -->

<a-bindgroup model="mod:./myModel.js">
  <a-bind prop="selected">
    <select id="my-select"></select>
  </a-bind>

  <a-repeat target="dom:#my-select" prop="options">
    <template>
      <option value="{{value}}">{{label}}</option>
    </template>
  </a-repeat>
</a-bindgroup>
```

### Preserving Existing Elements (`append`)

By default, `<a-repeat>` replaces the contents of its `target` container when rendering. Adding the `append` attribute tells `<a-repeat>` to leave pre-existing static elements in the `target` intact and render, update, and remove only its own generated items after them.

This is useful when you need a static placeholder or header inside the target container (such as an initial `<option value="">` in a `<select>`) without adding dummy data to your model.

`append` works in both standard (index-based) and keyed (`key`) modes. When iterating over an array of unique primitive values (like strings or numbers), you can also use `key="item"` (or `key="this"`) to key items by their value.

```javascript
// myModel.js

export default {
  selected: '',
  options: ['foo', 'bar', 'baz']
};
```

```html
<!-- page.html -->

<a-bindgroup model="mod:./myModel.js">
  <!-- Bind the Select element's value -->
  <a-bind prop="selected">
    <select id="my-select">
      <option value="">Choose...</option>
    </select>
  </a-bind>

  <!-- Append options after the static placeholder -->
  <a-repeat
    append
    target="dom:#my-select"
    prop="options"
    key="item">
    <template>
      <option value="{{item}}">{{item}}</option>
    </template>
  </a-repeat>
</a-bindgroup>
```

When options updates, `<a-repeat>` updates only the options it created while keeping `<option value="">Choose...</option>` as the first option.

### Keyed Rendering (key)

By default, `<a-repeat>` uses index-based rendering: when the array changes, it compares each item to the previous item at the same index and replaces any DOM nodes that changed. If you insert an item at the start of a list, sort it, or remove an item from the middle, every shifted row is destroyed and recreated.

Adding the `key` attribute switches `<a-repeat>` to keyed rendering, which tracks each rendered element by a unique identifier and moves and reuses the existing DOM nodes instead of recreating them.

***When to Use Keyed Rendering***

Use key when:

- Items are reordered, sorted, or filtered, or items are frequently inserted/removed at the start or middle of the list.

- Rows preserve DOM or component state that shouldn't be lost on updates - such as input focus and cursor position, details open state, CSS transitions/animations, or custom element internal state.

- Sharing a container with append: Keyed nodes are scoped to the `<a-repeat>` instance that created them, so `key` works safely when multiple `<a-repeat append target="...">` elements render into the same parent.

**Skip key (use default index-based rendering) when:**

- Your list is static or only appends/replaces items in place.

- Your template needs multiple sibling root elements (unless you wrap them in a single-root `<template>` containing a `<slot>`).

#### How to Use It

Set `key` to the unique property name (or dot-notation path) on each data item, and ensure every rendered row resolves to a single root HTML element.

**Example:** Object Array (key="id"):

```html
<!-- index.html -->
<ul id="task-list">
  <a-repeat model="todoStore" prop="tasks" key="id">
    <li class="task-row">
      <strong>{{title}}</strong>
      <input type="text" placeholder="Notes...">
    </li>
  </a-repeat>
</ul>
```

```javascript
// app.js

import ABind, { loader } from './a-bind.js';

const todoStore = {
  tasks: [
    { id: 101, title: 'Write docs' },
    { id: 102, title: 'Review PR' },
    { id: 103, title: 'Ship release' }
  ]
};

loader.define('todoStore', todoStore);

// Later, reordering tasks moves the existing <li> nodes
// without losing focus or typed text inside the <input>s:
todoStore.tasks = [
  todoStore.tasks[2],
  todoStore.tasks[0],
  todoStore.tasks[1]
];
ABind.update(todoStore, 'tasks', todoStore.tasks);
````

**Nested Paths and Primitive Arrays**

Nested keys: Dot notation is supported (e.g., key="meta.uuid").

Primitive arrays (strings/numbers): Use `key="item"` or `key="this"` to key by the value itself:

```html
< a-repeat model="tagsModel" prop="tags" key="item">
  <span class="tag">{{item}}</span>
< /a-repeat>
```

#### Important Rules and Behavior

- **Single root element required:** Every rendered row must have 1 root element (e.g., `<li>...</li>` or `<div>...</div>`). If a default template (without a `<slot>`) or a standalone named `<template id="...">` has multiple root elements or bare text nodes at the root, `<a-repeat>` will log a warning, disable `key`, and fall back to index-based rendering. When using a `<template>` wrapper with a `<slot>`, only the wrapper template requires a single root element (named `<template id="...">` elements stamped into the `<slot>` may contain multiple sibling elements).

- **Missing keys:** If an item's key resolves to null or undefined, that item falls back to non-keyed insertion at its current index.

- **How reused nodes update:** When a keyed item moves or stays in the list, `<a-repeat>` moves the existing DOM element rather than re-cloning the template or re-evaluating {{...}} text/attribute tokens. If the item object reference changes (`node.model !== item`), `<a-repeat>` updates `node.model = item` on the root element and propagates `.model` to descendant `<a-bind>` and `<a-repeat>` elements. If scope changes dynamically, `<a-repeat>` also updates `.scope` on descendant `<a-repeat>` elements without a scope attribute. If your rows need to reflect property changes on reused objects, use a custom element with a model setter as the root element or bind those fields via `<a-bind>`.

### Complex & Polymorphic Structures

When you need to render a variety of items that require different markup — such as a dynamic form made up of text inputs, datalists, and select dropdowns — you can place multiple named `<template id="...">` elements as direct children of `<a-repeat>`.

For each item in your data array, `<a-repeat>` checks `item.template` and renders the template with the matching id.

A `<template>` without an id acts as either:

 - **A fallback default template** (when it contains no `<slot>`), used whenever `item.template` does not match a named template.

- **A shared layout wrapper** (when it contains a `<slot>`), wrapping every item's matched `<template id="...">` inside a common outer structure to eliminate boilerplate.

**Shared Layout Wrapper (`<slot>`)**

If your polymorphic items share common surrounding HTML (such as a row container, label, or bound output), define a single `<template>` (no id) containing `<slot></slot>` alongside your named `<template id="...">` elements:

**Example:** Dynamic Form Controls

```javascript
// form.js

import ABind, { loader } from './a-bind.js';

const formModel = {
  username: 'ada',
  favoriteFruit: 'bar',
  role: 'baz',
  fruitOptions: ['foo', 'bar', 'baz'],
  roleOptions: [
    { value: 'foo', label: 'Viewer' },
    { value: 'bar', label: 'Editor' },
    { value: 'baz', label: 'Admin' }
  ]
};

const formSchema = {
  fields: [
    {
      template: 'tpl-text',
      label: 'Username',
      model: 'formModel',
      prop: 'username'
    },
    {
      template: 'tpl-datalist',
      label: 'Favorite Fruit',
      model: 'formModel',
      prop: 'favoriteFruit',
      listId: 'fruit-datalist',
      optionsProp: 'fruitOptions'
    },
    {
      template: 'tpl-select',
      label: 'Role',
      model: 'formModel',
      prop: 'role',
      selectId: 'role-select',
      optionsProp: 'roleOptions'
    }
  ]
};

loader.define('formModel', formModel);
loader.define('formSchema', formSchema);
```

```html
<a-bindgroup model="formModel">
  <a-repeat model="formSchema" prop="fields">
    <!-- Shared layout wrapper (no id, contains <slot>) -->
    <template>
      <div class="field-row">
        <div class="field-preview">
          <strong>{{prop}}:</strong>
          <a-bind prop="{{prop}}">
            <output></output>
          </a-bind>
        </div>

        <div class="field-control">
          <label>{{label}}</label>
          <slot>
            <span>Fallback Text</span>
          </slot>
        </div>
      </div>
    </template>

    <!-- Text Input -->
    <template id="tpl-text">
      <a-bind prop="{{prop}}">
        <input type="text">
      </a-bind>
    </template>

    <!-- Input + Datalist -->
    <template id="tpl-datalist">
      <a-bind prop="{{prop}}">
        <input type="text" list="{{listId}}">
      </a-bind>
      <datalist id="{{listId}}"></datalist>
      <a-repeat model="{{model}}" prop="{{optionsProp}}" target="#{{listId}}">
        <option>{{item}}</option>
      </a-repeat>
    </template>

    <!-- Select Dropdown -->
    <template id="tpl-select">
      <a-bind prop="{{prop}}">
        <select id="{{selectId}}"></select>
      </a-bind>
      <a-repeat model="{{model}}" prop="{{optionsProp}}" target="#{{selectId}}">
        <option value="{{value}}">{{label}}</option>
      </a-repeat>
    </template>
  </a-repeat>
</a-bindgroup>
```

#### How it Works

- **Template placement:** Named `<template id="...">` elements (and the optional wrapper `<template>`) must be direct children of `<a-repeat>`.

- **Wrapper & `<slot>` stamping:** When a default `<template>` contains a `<slot>`, `<a-repeat>` renders the wrapper, binds all wrapper expressions ({{...}}, `<a-bind>`, etc.), renders the template matching item.template, and replaces `<slot>` with the result. If item.template does not match any named template, any fallback children inside `<slot>...</slot>` are unwrapped and rendered in its place.

- **Attribute interpolation on `<a-bind>`:** The outer `<a-repeat>` resolves {{model}} and {{prop}} before `<a-bind>` connects, allowing different rows to bind dynamically (or inherit a shared model from `<a-bindgroup>`).

- **Nested `<a-repeat>` isolation:** When `<a-repeat>` encounters a nested `<a-repeat>` inside a template, it interpolates the nested element's attributes (model, prop, target) using the outer item, then stops recursing so inner tokens like {{item}}, {{value}}, and {{label}} are preserved for the inner loop. Unless the nested `<a-repeat>` declares a model attribute (such as model="{{model}}"), it receives the current item as its model.

- **scope fallback & async resolution:** Setting scope on `<a-repeat>` provides a fallback object for {{token}} lookups and nested `<a-repeat>` loops when a property is not present on `item`. `<a-repeat>` waits for pending async scope loads before its initial render (preventing race conditions with `model`) and re-renders if `scope` changes dynamically. (Note: `<a-bind>` elements do not inherit scope from `<a-repeat>`. You must use `<a-bindgroup>` or `model="{{model}}"` on `<a-bind>` instances.)

- **Populating select and datalist elements via target:** The browser's HTML parser does not allow custom elements like `<a-repeat>` inside some HTML elements such as `<select>` or `<datalist>`. In these cases, place `<a-repeat>` as a sibling and point it at the element with `target="#..."` (or `target="#{{id}}"`). `<a-bind>` observes child mutations on non-void elements, so once `<a-repeat>` inserts the `<option>` elements, `<a-bind>` automatically selects the matching option for the model's current value.

**Tips**

- **Keep target IDs unique:** If multiple rows render a datalist or select, give each item a unique id so `target="#..."` resolves to the intended element.

- **Keyed rendering (key):** If you add `key="..."` to `<a-repeat>`, using a single-root `<template>` wrapper with `<slot>` lets your named templates (tpl-datalist, tpl-select, etc.) contain multiple sibling elements without disabling keyed rendering.

## Strategies for Loading Models

There may be times when your model resides at a remote API endpoint, or it may even live on a CDN. Here are some strategies for loading various types of models.

### Loading ES Modules from a CDN

You can pass a full URL to import an ES Module directly from a CDN (like unpkg or jsdelivr).

**Requirement:** The file at the URL must be an ES Module (it must `export default` a class or object).

```html
<!-- Load a specific class from a CDN -->

<a-bind
  model="mod:https://esm.sh/uuid"
  prop="v4"
  elem-prop="textContent">

  <span></span>
</a-bind>

<!-- Using a bindgroup to share the remote model -->

< a-bindgroup model="mod:https://cdn.jsdelivr.net/npm/some-library/dist/model.mjs">
  < a-bind prop="userName"><output></output></a-bind>
  < a-bind prop="email"><output></output></a-bind>
< /a-bindgroup>
```

### Loading JSON Data from an API

The Loader does not have a built-in fetch. Therefore, you cannot simply put an API endpoint in the model attribute. However, you can use Top-Level Await within a "Wrapper Module" to bridge the gap.

```javascript
<textarea>
// api-bridge.js

const response = await fetch('https://api.com/users');
const data = await response.json();

// Export the JSON data as the default model

export default data;
</textarea>
```

Now use the mod: prefix to point to your local bridge file.

```html
<textarea>
<!-- ARepeat example iterating over API results -->
<a-repeat model="mod:./api-bridge.js" prop="users">
  <template>
    <div class="user-card">
      <h3>{{name}}</h3>
      <span>{{email}}</span>
    </div>
  </template>
</a-repeat>
</textarea>
```

### Using loader.define() (pre-fetching)

If you prefer to handle the fetching in your main application script rather than creating wrapper modules, you can fetch the data and "define" it with a key. ABind will wait for this key to exist.

```javascript
import { loader } from './a-bind.min.js';

fetch('https://api.example.com/products')
  .then(res => res.json())
  .then(data => {
    loader.define('my-api-data', data);
  });
```

You can now use that key string directly. The elements will remain empty/idle until loader.define is called.

```html
<!-- The component waits for 'my-api-data' to be defined -->

a-repeat model="my-api-data" prop="products">
  <div>{{productName}} - {{price}}</div>
/a-repeat>
```

## Debugging

Struggling to see why a value isn't updating? Add the "debug" attribute to any a-bind or a-repeat instance.

```html
<a-bind debug ...>
  <input>
</a-bind>
```

Open your browser console. You will see logs grouping the lifecycle events.

## Examples

### Text (and similar) Input

```html
  <a-bind model="mod:./MyModel.js" prop="name">
    <input name="name">
  </a-bind>
```

### Checkbox (boolean)

```html
  <a-bind model="mod:./MyModel.js" prop="wantsSpam">
    <input type="checkbox" name="wants-spam">
  </a-bind>
```

### Checkbox (with value)

```html
  <a-bindgroup model="mod:./MyModel.js">
    <a-bind prop="preferredCommunication">
      <input type="checkbox" name="preferred-communication[]" value="email">
      <input type="checkbox" name="preferred-communication[]" value="phone">
    </a-bind>
  </a-bindgroup>
```

### Checkboxes (bound to array)

```javascript
  // MyModel.js
  const myModel = {
    checkboxValues: ['foo', 'baz'];
    ....
  }

  export default MyModel;
```

```html
  <a-bindgroup
    model="mod:./MyModel.js"
    prop="checkboxValues">

    <a-bind>
      <input
        type="checkbox"
        name="checks[]"
        value="foo">
    </a-bind>

    <a-bind>
      <input
        type="checkbox"
        name="checks[]"
        value="bar">
    </a-bind>

    <a-bind>
      <input
        type="checkbox"
        name="checks[]"
        value="baz">
    </a-bind>
</a-bindgroup>
```

### Radio Inputs

```html
  <a-bindgroup
    model="mod:./MyModel.js"
    prop="preferredCommunication">

    <a-bind>
      <input type="radio" name="preferred-communication" value="email">
    </a-bind>
    <a-bind>
      <input type="radio" name="preferred-communication" value="phone">
    </a-bind>
  </a-bindgroup>
```

### Select Input

```html
  <a-bind model="mod:./MyModel.js" prop="options">
    <select name="colors">
      <option>Red</option>
      <option>Blue</option>
      <option>Green</option>
    </select>
  </a-bind>
```

### Select (Multiple) Input

```javascript
  // MyModel.js
  const myModel = {
    options: ['Red', 'Green'];
    ....
  }

  export default MyModel;
```

```html
  <!-- index.html -->
  <a-bind model="mod:./MyModel.js" prop="options">
    <select name="colors">
      <option>Red</option>
      <option>Blue</option>
      <option>Green</option>
    </select>
  </a-bind>
```

### Color Input

```html
  <a-bindgroup
    model="mod:./MyModel.js"
    prop="color">

    <a-bind>
      <input type="color">
    </a-bind>

    <!-- sets value of output element -->
    <a-bind pull>

      <!-- sets background color -->
      <a-bind
        pull
        elem-prop="style.background">

        <output></output>
      </a-bind>
    </a-bind>
  </a-bindgroup>
```

### Buttons

**Button text mirrors property value, but button value does not**

```html
  <a-bind
    model="mod:./MyModel.js"
    prop="buttonValue"
    elem-prop="textContent"
    event="click"
    func="doSomething">

    <button value="new value">
      ...
    </button>
</a-bind>
```

**Button text does not mirror property value, but button value does**

```html
  <a-bind
    model="mod:./MyModel.js"
    prop="buttonValue"
    event="click"
    func="doSomething">

    <button>Click Me!</button>
</a-bind>
```

**both button text and value mirror property value**

```html
  <a-bindgroup
    model="mod:./MyModel.js"
    prop="buttonValue">

    <!-- sets button value and click handler -->
    <a-bind
      event="click"
      func="doSomething">

      <!-- sets button text -->
      <a-bind
        pull
        elem-prop="textContent">

        <button>...</button>
      </a-bind>
    </a-bind>
  </a-bindgroup>
```

## Synchronizing Multiple Model Instances

By default, `a-bind` tracks subscriptions by **object identity** (`WeakMap`) and property name.

- Multiple `<a-bind>` elements pointing to the **same** model reference automatically stay in sync.

- Separate instances of a class or Custom Element (e.g. two `<my-widget>` elements or two `new Model()` objects) have distinct references, so updating one does not automatically update the others.

Depending on your architecture, there are two ways to synchronize a property across multiple instances when one changes.

---

### Option 1: Bind instances to a shared state model (Declarative)

If multiple elements or Custom Elements should share a value, register a single shared model with `loader.define()` and bind each instance to it via `<a-bindgroup>` / `<a-bind>`.

If the bound elements are Custom Elements, have them dispatch a `change` event (with `composed: false`, the default for `new Event(...)`, so internal shadow-DOM events don't leak) whenever the synced property is updated:

```javascript
const abindUpdate = Symbol.for('abind.update');

class MyWidget extends HTMLElement {
  #value = '';

  get value() { return this.#value; }
  set value(val) {
    if (this.#value === val) return;
    this.#value = val;
    // Update internal shadow-DOM bindings (model="this")
    globalThis[abindUpdate]?.(this, 'value', val);
    // Notify outer <a-bind> listeners
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
```

Then bind all instances to the same shared object and property in HTML:

```html
<script type="module">
  import { loader } from './a-bind.js';

  loader.define('shared', {
    themeColor: '#00ff00',
    fontSize: 16
  });
</script>

<!-- All widgets in this group stay synced on "themeColor" -->
<a-bindgroup model="shared" prop="themeColor">
  <a-bind event="change">
    <my-widget></my-widget>
  </a-bind>

  <a-bind event="change">
    <my-widget></my-widget>
  </a-bind>
</a-bindgroup>
```

**Tip:** Use `<a-bind pull>` instead of event="change" if you only want one-way broadcasting from a master model/control down to all instances.

### Option 2: Broadcast instances with `crosstownBus` (Automatic)

If instances bind internally to this (for example, `<a-bindgroup model="this">` inside a Custom Element's shadow DOM) and you want them to sync automatically anywhere on the page without wrapper markup, use crosstownBus:

- Subscribe each instance to a shared channel key using crosstownBus.hopOn() (and clean up the returned unsubscribe function on disconnect).

- In the property setter, update the instance's own bindings via ABind.update(this, prop, value) and broadcast the change to sibling instances via crosstownBus.announce().

- Guard against redundant updates (if (this.#value === value) return;) to prevent feedback loops.

```javascript
import ABind, { crosstownBus } from './a-bind.js';

class SyncedModel {
  #state = { title: '', count: 0 };
  #unsubscribe = null;

  constructor() {
    this.#unsubscribe = crosstownBus.hopOn('SyncedModel::sync', ({ prop, value }) => {
      if (this.#state[prop] === value) return;
      this.#applyLocal(prop, value);
    });
  }

  #applyLocal(prop, value) {
    this.#state[prop] = value;
    ABind.update(this, prop, value);
  }

  get title() { return this.#state.title; }
  set title(value) {
    if (this.#state.title === value) return;
    this.#applyLocal('title', value);
    crosstownBus.announce('SyncedModel::sync', { prop: 'title', value });
  }

  get count() { return this.#state.count; }
  set count(value) {
    if (this.#state.count === value) return;
    this.#applyLocal('count', value);
    crosstownBus.announce('SyncedModel::sync', { prop: 'count', value });
  }

  destroy() {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }
}
```
**Note:** For a Custom Element, move the `hopOn` subscription into connectedCallback() and the `#unsubscribe?.()` cleanup into disconnectedCallback().

### Syncing Multiple Properties

To sync several properties across instances of a model class, use a separate channel per property (e.g., `MyModel::${propName}`) or pass a { prop, value } payload through a shared class channel:

```javascript
// Subscribe
this.#unsubscribe = crosstownBus.hopOn('MyModel::sync', ({ prop, value }) => {
  if (this[prop] === value) return;
  this.#applyLocal(prop, value); // updates backing field + calls ABind.update(this, prop, value)
});

// Broadcast inside a setter
crosstownBus.announce('MyModel::sync', { prop: 'title', value });
```

**Decoupled updates:** If a component should not import a-bind.js directly for local notifications, ABind.update is also exposed globally via `globalThis[Symbol.for('abind.update')]?.(this, prop, value)`.

## Edge Cases

### Model updating twice

There is an edge case where the model will update twice if you have an html element which is bound to a model property and you have a click or pointerdown event listener attached to the bound element's parent (or window or document) which also updates the same property.

One solution is to add a "updateBound" property to your model. In the event listener callback, set `updateBound` to `false` before you change the property value. Then wherever in your model you invoke `ABind.update` or `globalThis[abindUpdate]`, first check if `updateBound` is `true`.

### Inputs (checkbox, radio, color) require two clicks to change state.

This can happen if:

1. You are binding a model to a custom element.

2. The custom element itself is using a-bind to bind inputs in the shadow DOM to it's own properties.

**The Fix:**

1. Add an event listener(s) to the input(s) in the shadow DOM. The particular listener should match whatever `event` the outer a-bind is bound to (default is 'input'). In the event listener callback, stop event propagation e.g. `event.stopPropagation()`.

```html
  <!-- index.html -->
<head>
  <script type="module">
    import ABind from './a-bind.min.js';
    import { loader } from './a-bind.min.js';

    const abindUpdate = Symbol.for('abind.update');

    const MyModel = { wantsSpam: false }

    loader.define('mymodel', MyModel);

    class CustomElement extends HTMLElement {
      #value;
      #input;
      #abortController = null;

      static template = document.createElement('template');
      static {
        this.template.innerHTML = `
          <a-bind model="this" prop="value" elem-prop="checked">
            <input type="checkbox" id="my-input">
          </a-bind>
        `
      }

      constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.append(MyModel.template.content.cloneNode(true));
      }

      connectedCallback() {
        this.#abortController = new AbortController();
        this.#input = this.shadowRoot.getElementById('my-input');

        // Add an event listener to stop event propagation when interacting with inputs inside the shadow DOM.
        this.#input.addEventListener('input', e => e.stopPropagation(), { signal: this.#abortController.signal });
      }

      disconnectedCallback() {
        // remove event listeners
        if (this.#abortController) {
          this.#abortController.abort();
          this.#abortController = null;
        }
      }

      get value() { return this.#value }
      set value(value) {
        const newValue = !!value;

        // An equality guard prevents infinite loop-backs
        if (newValue === this.#value) return;

        this.#value = newValue;

        // This only updates the current instance of custom-element
        globalThis[abindUpdate]?.(this, 'value', this.#value);

        // This updates all instances of custom-element
        // Assuming `input` (the default) is the event to which the external a-bind is bound
        this.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    if (!customElements.get('custom-element')) customElements.define('custom-element', CustomElement);
  </script>
</head>

<body>
  <a-bindgroup model="mymodel" prop="wantsSpam">
    <a-bind>
      <output></output>
    </a-bind>

    <a-bind>
      <custom-element></custom-element>
    </a-bind>
  </a-bindgroup>
</body>
```

## Change Log

v3.8
- **`ARepeat` layout wrapper `<slot>` support:** Added support for using a default `<template>` (without an `id`) containing a `<slot>` element as a shared layout wrapper for named `<template id="...">` items. Matched named templates are stamped into the `<slot>` after wrapper bindings resolve, fallback `<slot>` content is unwrapped if no named template matches, and keyed rendering (`key`) allows multi-node named templates when wrapped inside a single-root `<slot>` wrapper.

- **`ARepeat` `scope` race-condition & reactivity fixes:** Deferred initial `#subscribe()` / `#render()` while an async `scope` attribute load is in flight (`#scopePending`) so `model` and `scope` can resolve in any order without missing scope tokens or nested `<a-repeat>` scopes; tracked `#renderedScope` so dynamic `scope` updates properly re-render items and propagate `scope` to nested `<a-repeat>` elements; supported `scope`-only bindings (`(model || scope) && prop`) in `connectedCallback()`; and handled `scope` attribute removal cleanly.

v3.7
- **ABind:** added ability to handle/normalize any W3C valid formatting (newlines etc.) in HTML attribute values.

- Changed **`ARepeat` (`appendMode` property):** Renamed the JS getter/setter `append` (and internal `#append` field) to `appendMode` (`#appendMode`) to avoid shadowing the standard DOM `Element.prototype.append()` method. The `append` HTML attribute (`<a-repeat append>`) remains unchanged. *(Breaking change only for JS callers reading or assigning `el.append` directly.)*

- **`ARepeat` DOM appending:** Resolved `TypeError: parent.append is not a function` during rendering when `<a-repeat>` renders into itself without a `target` attribute (via renaming `append` > `appendMode`).

- **`ARepeat` logger mapping:** Updated `#attachLogger()` to map `'append'` to `'appendMode'` (and convert kebab-case `observedAttributes` to camelCase) so debug output logs the boolean state instead of `Element.prototype.append`.

- **`ARepeat` async template loading:** Awaited `#initTemplates()` in `connectedCallback()` so external `template` selectors finish loading before `#subscribe()` / `#render()` runs.

- **`ARepeat` `<a-bindgroup>` lifecycle:** Registered `<a-repeat>` with its parent `<a-bindgroup>` in `connectedCallback()` and unregistered it in `disconnectedCallback()`.

- **`ARepeat` in-place array updates:** Stored a shallow copy (`[...data]`) in `#render()` so in-place array mutations are detected rather than skipped as unchanged references.

- **`ARepeat` whitespace & multi-node templates:** Restricted the non-keyed `canOptimize` shortcut in `#render()` to require both `parent.children.length === oldData.length` and `parent.childNodes.length === oldData.length`, falling back to `replaceChildren(fragment)` so whitespace text nodes do not accumulate or orphan on updates.

- **`ARepeat` nullish items:** Guarded `item?.template` in `#render()`'s `createNode()` helper to prevent a `TypeError` when arrays contain `null` or `undefined`.

- **`ABindgroup` model updates & upgrade handling:** Cleared `#modelInstance` when the `model` attribute changes, captured pre-upgrade `model` properties in `connectedCallback()`, initialized when either `#modelKey` or `#modelInstance` is set, passed `this` context to `loader.load()` in `#resolveModel()`, and cleaned up `#childObserver` and `#isConnected` in `disconnectedCallback()`.

- **`Loader` DOM polling:** Replaced the nonexistent `this.wait(pollInterval)` call in `Loader.#when()` with `new Promise(r => setTimeout(r, pollInterval))`, restoring retry polling for DOM selectors.

v3.6

- **ABind:** Guarded `applyUpdate()` and the bound element's event listener with `#isUpdatingBound` so `ABind` ignores synchronous DOM events (e.g., `input`) manually dispatched inside property setters when updating the view from the model, preventing endless update loops between elements bound to the same property.

- Fixed a self-echo feedback loop in `ABind` where rapid `input` events (e.g., `<input type="color">`, `<input type="range">`) caused stale values to snap back or oscillate when `crosstownBus.announce()` or synchronous model setters triggered `#updateBound` on the originating binding.

- **Loader (`dom:` selector resolution):** Reject with a descriptive `Error` (`Loader: Invalid selector "..."`) when a `dom:` or DOM selector is syntactically invalid, rather than catching the `SyntaxError` from `querySelector()` and returning `null`.

- **Loader (Shadow DOM `>>>` selectors):** Validate all selector segments upfront before polling so invalid `>>>` sub-selectors fail immediately instead of waiting for host elements to appear.

v3.5
- Added `append` attribute to `a-repeat`. Adding the `append` attribute tells `<a-repeat>` to leave pre-existing static elements in the `target` intact and handle only its own generated items after them.

v3.1.2
- Tweaked throttle (debounce) functionality to account for certain edge cases.

v3.1.1
- Exposed modelValue and boundValue in the logger.

v3.1
- Added globalThis[Symbol.for('abind.update')] to allow independent custom elements to trigger updates without direct imports or the overhead of customElements.get(). Usage in your project:

  - const abindUpdate = Symbol.for('abind.update');
  - ...
  - globalThis[abindUpdate]?.(this, 'propertyName', value);

v3.0.0
- Refactor: Split codebase into ES modules (ABind, ABindgroup, ARepeat, Loader, Bus, PathResolver, Schedule).

- Attributes: Standardized attribute names. Changed elem-attr to elem-prop to better reflect behavior.

- a-repeat: Added full support for template rendering and keyed updates.

- a-bindgroup: added support for 'prop' attribute in addition to 'model' so things like radio groups can share the same model and property.

- Loader: Enhanced resolution for mod: and dom: prefixes.

- Security: PathResolver now blocks prototype pollution attempts.

v2.0.1
- made logger more helpful
- fixed issues with css bindings

- v2.0.0
- Added `<a-bindgroup model="...">` to group several `<a-bind>` elements without having to set `model="..."` on every `<a-bind>` element.
- Added Schedule to use requestAnimationFrame() to batch rapid updates once per frame.
- Added Pub/Sub (Bus) to handle updates in large apps.

- v1.0.0 : Woohoo!
