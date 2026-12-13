/**
 * @file inputSchema.js
 */

const inputSchema = {
  inputs: [
    {
      template: 'tpl-text',
      label: 'Text Input',
      model: 'testObject',
      prop: 'textValue',
      newval: 'foo',
      code: `
      <template id="tpl-text">
        <a-bind
          model="{{model}}"
          prop="{{prop}}">

          <input type="text">
        </a-bind>
      </template>`
    },
    {
      template: 'tpl-color',
      label: 'Color Input',
      model: 'testObject',
      prop: 'colorValue',
      newval: '#ffa500',
      code: `
      <template id="tpl-color">
        <a-bindgroup
          model="{{model}}"
          prop="{{prop}}">

          <a-bind>
            <input type="color">
          </a-bind>

          <a-bind pull>
            <a-bind
              pull
              elem-prop="style.background">

              <output></output>
            </a-bind>
          </a-bind>
        </a-bindgroup>
      </template>`
    },
    {
      template: 'tpl-select',
      label: 'Select (label == value)',
      model: 'testObject',
      prop: 'selectedValue',
      selectId: 'obj-select',
      optionsProp: 'optionsA',
      newval: 'foo',
      code: `
      <template id="tpl-select">
        <a-bind
          model="{{model}}"
          prop="{{prop}}">

          <select id="{{selectId}}"></select>
        </a-bind>

        <a-repeat
          model="{{model}}"
          prop="{{optionsProp}}"
          target="#{{selectId}}">

          <option>{{item}}</option>
        </a-repeat>
      </template>`
    },
    {
      template: 'tpl-select2',
      label: 'Select (label != value)',
      model: 'testObject',
      prop: 'selectedValue',
      selectId: 'obj-select2',
      optionsProp: 'optionsB',
      newval: 'foo',
      code: `
      <template id="tpl-select2">
        <a-bind
          model="{{model}}"
          prop="{{prop}}">

          <select id="{{selectId}}"></select>
        </a-bind>

        <a-repeat
          model="{{model}}"
          prop="{{optionsProp}}"
          target="#{{selectId}}">

          <option value="{{value}}">{{label}}</option>
        </a-repeat>
      </template>
      `
    },
    {
      template: 'tpl-select-multi',
      label: 'Select (multiple)',
      model: 'testObject',
      prop: 'selectedArray',
      selectId: 'obj-select-multi',
      optionsProp: 'optionsA',
      newval: 'bar, boom',
      code: `
      <template id="tpl-select-multi">
        <a-bind model="{{model}}" prop="{{prop}}">
          <select multiple id="{{selectId}}"></select>
        </a-bind>

        <a-repeat model="{{model}}" prop="{{optionsProp}}" target="#{{selectId}}">
          <option>{{item}}</option>
        </a-repeat>
      </template>
      `
    },
    {
      template: 'tpl-datalist',
      label: 'Datalist',
      model: 'testObject',
      prop: 'optionsA',
      listId: 'obj-datalist',
      newval: 'bing, bang, boom',
      code: `
      <template id="tpl-datalist">
        <input type="text" list="{{listId}}">

        <datalist id="{{listId}}"></datalist>

        <a-repeat model="{{model}}" prop="{{prop}}" target="#{{listId}}">
          <option>{{item}}</option>
        </a-repeat>
      </template>
      `
    },
    {
      template: 'tpl-checkbox-bool',
      label: 'Checkbox (boolean)',
      model: 'testObject',
      prop: 'isChecked',
      newval: false,
      code: `
      <template id="tpl-checkbox-bool">
        <a-bind
          model="{{model}}"
          prop="{{prop}}"
          elem-prop="checked">

          <input type="checkbox" value={{value}}>
        </a-bind>
      </template>
      `
    },
    {
      template: 'tpl-checkbox-value',
      label: 'Checkbox value="bar"',
      model: 'testObject',
      prop: 'checkboxValue',
      newval: 'foo',
      code: `
      <template id="tpl-checkbox-value">
        <a-bind model="{{model}}" prop="{{prop}}">
          <input type="checkbox" value="bar">
        </a-bind>
      </template>
      `
    },
    {
      template: 'tpl-radio',
      label: 'Radio Inputs',
      labelFoo: 'value="foo"',
      labelBar: 'value="bar"',
      model: 'testObject',
      prop: 'selectedValue',
      newval: 'foo',
      code: `
      <template id="tpl-radio">
        <a-bindgroup
          model="{{model}}"
          prop="{{prop}}">

          <label>
            {{labelFoo}}
            <a-bind>
              <input type="radio" name="obj-radios" value="foo">
            </a-bind>
          </label>

          <label>
            {{labelBar}}
            <a-bind>
              <input type="radio" name="obj-radios" value="bar">
            </a-bind>
          </label>
        </a-bindgroup>
      </template>
      `
    },
    {
      template: 'tpl-buttonA',
      label: 'Button (text & value mirror property)',
      model: 'testObject',
      prop: 'selectedValue',
      newval: 'foo',
      code: `
      <template id="tpl-buttonA">
        <a-bindgroup
          model="{{model}}"
          prop="{{prop}}">

          <a-bind event="click">
            <a-bind pull elem-prop="textContent">
              <button></button>
            </a-bind>
          </a-bind>
        </a-bindgroup>
      </template>
      `
    },
    {
      template: 'tpl-buttonB',
      label: 'Button value="bar"',
      model: 'testObject',
      prop: 'selectedValue',
      newval: 'foo',
      code: `
      <template id="tpl-buttonB">
        <a-bindgroup
          model="{{model}}"
          prop="{{prop}}">

          <a-bind push event="click">
            <button value="bar">Click Me!</button>
          </a-bind>
        </a-bindgroup>
      </template>
      `
    },
    {
      template: 'tpl-buttonAlert',
      label: 'Button (alert on click)',
      model: 'testObject',
      prop: 'selectedValue',
      newval: 'Baz!',
      code: `
      <template id="tpl-buttonAlert">
        <a-bindgroup
          model="{{model}}"
          prop="{{prop}}">

          <a-bind event="click" func="notify">
            <button>Click Me!</button>
          </a-bind>
        </a-bindgroup>
      </template>
      `
    },
    {
      template: 'tpl-range',
      label: 'Range',
      model: 'testObject',
      prop: 'rangeValue',
      newval: '95',
      code: `
      <template id="tpl-range">
        <a-bind model={{model}} prop="{{prop}}">
          <input type="range" min="0" max="100">
        </a-bind>
      </template>
      `
    },
    {
      template: 'tpl-progress',
      label: 'Progress',
      model: 'testObject',
      prop: 'rangeValue',
      newval: '25',
      code: `
      <template id="tpl-progress">
        <a-bind pull model={{model}} prop="{{prop}}">
          <progress min="0" max="100"></progress>
        </a-bind>
      </template>
      `
    },
    {
      template: 'tpl-editable',
      label: 'div (contenteditable)',
      model: 'testObject',
      prop: 'editableValue',
      newval: '<p><i>Bang</i></p>',
      code: `
      <template id="tpl-editable">
        <a-bind
          model={{model}}
          prop="{{prop}}"
          elem-prop="innerHTML">

          <div contenteditable>
        </a-bind>
      </template>
      `
    }
  ]
};

export default inputSchema;
