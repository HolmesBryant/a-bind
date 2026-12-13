/**
 * @file testObject.js
 */

import ABind from '../dist/a-bind.min.js';

const testObject = {
	buttonValue: "Initial Value",
	checkboxValue: 'bar',
	isChecked: true,
	colorValue: "#cd5c5c",
	editableValue: "<p>Eiusmod magna eiusmod anim</p>",
	_optionsA: ['foo', 'bar', 'baz', 'boom'],
	optionsB: [
		{value: 'foo', label: 'FOO!'},
		{value: 'bar', label: 'BAR!'},
		{value: 'baz', label: 'BAZ!'},
		{value: 'boom', label: 'BOOM!'},
	],
	radioValue: 'bar',
	rangeValue: 30,
	selectedValue: "bar",
	textValue: "Initial Text",
	_selectedArray: ['foo', 'baz'],

	notify(event, bound, model) {
    alert(bound.value);
	},

	get optionsA() { return this._optionsA },
	set optionsA(value) {
		if (typeof value === 'string') value = value.split(',').map(i => i.trim());
		if (value === this._optionsA) return;
		this._optionsA = value;
		ABind.update(this, 'optionsA', value);
	},

	get selectedArray() { return this._selectedArray },
	set selectedArray(value) {
		if (typeof value === 'string') value = value.split(',').map(i => i.trim());
		if (value === this._selectedArray) return;
		this._selectedArray = value;
		ABind.update(this, 'selectedArray', value);
	},
}

export default testObject;
