/**
 * @file basic.js
 */
const basic = {
	value: 'text value',
	buttonValue: 'button value',
	colorValue: '#ffa500',
	numberValue: 35,
	radioValue: 'foo',
	checkboxValue: 'foo',
	checkboxBool: true,
	selectedValue: 'bar',
	selectedMultiValue: ['bar', 'boom'],
	notify(event, bound, model) { alert(bound.value) }
}

export default basic;
