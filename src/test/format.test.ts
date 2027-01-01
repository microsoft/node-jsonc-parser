/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/
'use strict';

import * as assert from 'node:assert';
import { suite, test } from 'node:test';
import * as Formatter from '../impl/format.js';
import { applyEdits, FormattingOptions, Range } from '../main.js';

suite('JSON - formatter', () => {

	function format(content: string, expected: string, insertSpaces = true, insertFinalNewline = false, keepLines = false) {
		let range: Range | undefined = void 0;
		const rangeStart = content.indexOf('|');
		const rangeEnd = content.lastIndexOf('|');
		if (rangeStart !== -1 && rangeEnd !== -1) {
			content = content.substring(0, rangeStart) + content.substring(rangeStart + 1, rangeEnd) + content.substring(rangeEnd + 1);
			range = { offset: rangeStart, length: rangeEnd - rangeStart };
		}

		const edits = Formatter.format(content, range, { tabSize: 2, insertSpaces, insertFinalNewline, eol: '\n', keepLines });

		for (let i = edits.length - 1; i >= 0; i--) {
			const edit = edits[i];
			content = content.substring(0, edit.offset) + edit.content + content.substring(edit.offset + edit.length);
		}

		assert.strictEqual(content, expected);
	}

	test('object - single property', () => {
		const content = [
			'{"x" : 1}'
		].join('\n');

		const expected = [
			'{',
			'  "x": 1',
			'}'
		].join('\n');

		format(content, expected);
	});
	test('object - multiple properties', () => {
		const content = [
			'{"x" : 1,  "y" : "foo", "z"  : true}'
		].join('\n');

		const expected = [
			'{',
			'  "x": 1,',
			'  "y": "foo",',
			'  "z": true',
			'}'
		].join('\n');

		format(content, expected);
	});
	test('object - no properties ', () => {
		const content = [
			'{"x" : {    },  "y" : {}}'
		].join('\n');

		const expected = [
			'{',
			'  "x": {},',
			'  "y": {}',
			'}'
		].join('\n');

		format(content, expected);
	});
	test('object - nesting', () => {
		const content = [
			'{"x" : {  "y" : { "z"  : { }}, "a": true}}'
		].join('\n');

		const expected = [
			'{',
			'  "x": {',
			'    "y": {',
			'      "z": {}',
			'    },',
			'    "a": true',
			'  }',
			'}'
		].join('\n');

		format(content, expected);
	});

	test('array - single items', () => {
		const content = [
			'["[]"]'
		].join('\n');

		const expected = [
			'[',
			'  "[]"',
			']'
		].join('\n');

		format(content, expected);
	});

	test('array - multiple items', () => {
		const content = [
			'[true,null,1.2]'
		].join('\n');

		const expected = [
			'[',
			'  true,',
			'  null,',
			'  1.2',
			']'
		].join('\n');

		format(content, expected);
	});

	test('array - no items', () => {
		const content = [
			'[      ]'
		].join('\n');

		const expected = [
			'[]'
		].join('\n');

		format(content, expected);
	});

	test('array - nesting', () => {
		const content = [
			'[ [], [ [ {} ], "a" ]  ]'
		].join('\n');

		const expected = [
			'[',
			'  [],',
			'  [',
			'    [',
			'      {}',
			'    ],',
			'    "a"',
			'  ]',
			']',
		].join('\n');

		format(content, expected);
	});

	test('syntax errors', () => {
		const content = [
			'[ null  1.2 "Hello" ]'
		].join('\n');

		const expected = [
			'[',
			'  null  1.2 "Hello"',
			']',
		].join('\n');

		format(content, expected);
	});

	test('syntax errors 2', () => {
		const content = [
			'{"a":"b""c":"d" }'
		].join('\n');

		const expected = [
			'{',
			'  "a": "b""c": "d"',
			'}',
		].join('\n');

		format(content, expected);
	});

	test('empty lines', () => {
		const content = [
			'{',
			'"a": true,',
			'',
			'"b": true',
			'}',
		].join('\n');

		const expected = [
			'{',
			'\t"a": true,',
			'\t"b": true',
			'}',
		].join('\n');

		format(content, expected, false);
	});
	test('single line comment', () => {
		const content = [
			'[ ',
			'//comment',
			'"foo", "bar"',
			'] '
		].join('\n');

		const expected = [
			'[',
			'  //comment',
			'  "foo",',
			'  "bar"',
			']',
		].join('\n');

		format(content, expected);
	});
	test('block line comment', () => {
		const content = [
			'[{',
			'        /*comment*/     ',
			'"foo" : true',
			'}] '
		].join('\n');

		const expected = [
			'[',
			'  {',
			'    /*comment*/',
			'    "foo": true',
			'  }',
			']',
		].join('\n');

		format(content, expected);
	});
	test('single line comment on same line', () => {
		const content = [
			' {  ',
			'        "a": {}// comment    ',
			' } '
		].join('\n');

		const expected = [
			'{',
			'  "a": {} // comment    ',
			'}',
		].join('\n');

		format(content, expected);
	});
	test('single line comment on same line 2', () => {
		const content = [
			'{ //comment',
			'}'
		].join('\n');

		const expected = [
			'{ //comment',
			'}'
		].join('\n');

		format(content, expected);
	});
	test('block comment on same line', () => {
		const content = [
			'{      "a": {}, /*comment*/    ',
			'        /*comment*/ "b": {},    ',
			'        "c": {/*comment*/}    } ',
		].join('\n');

		const expected = [
			'{',
			'  "a": {}, /*comment*/',
			'  /*comment*/ "b": {},',
			'  "c": { /*comment*/}',
			'}',
		].join('\n');

		format(content, expected);
	});

	test('block comment on same line advanced', () => {
		const content = [
			' {       "d": [',
			'             null',
			'        ] /*comment*/',
			'        ,"e": /*comment*/ [null] }',
		].join('\n');

		const expected = [
			'{',
			'  "d": [',
			'    null',
			'  ] /*comment*/,',
			'  "e": /*comment*/ [',
			'    null',
			'  ]',
			'}',
		].join('\n');

		format(content, expected);
	});

	test('multiple block comments on same line', () => {
		const content = [
			'{      "a": {} /*comment*/, /*comment*/   ',
			'        /*comment*/ "b": {}  /*comment*/  } '
		].join('\n');

		const expected = [
			'{',
			'  "a": {} /*comment*/, /*comment*/',
			'  /*comment*/ "b": {} /*comment*/',
			'}',
		].join('\n');

		format(content, expected);
	});

	test('multiple mixed comments on same line', () => {
		const content = [
			'[ /*comment*/  /*comment*/   // comment ',
			']'
		].join('\n');

		const expected = [
			'[ /*comment*/ /*comment*/ // comment ',
			']'
		].join('\n');

		format(content, expected);
	});

	test('range', () => {
		const content = [
			'{ "a": {},',
			'|"b": [null, null]|',
			'} '
		].join('\n');

		const expected = [
			'{ "a": {},',
			'"b": [',
			'  null,',
			'  null',
			']',
			'} ',
		].join('\n');

		format(content, expected);
	});

	test('range with existing indent', () => {
		const content = [
			'{ "a": {},',
			'   |"b": [null],',
			'"c": {}',
			'}|'
		].join('\n');

		const expected = [
			'{ "a": {},',
			'   "b": [',
			'    null',
			'  ],',
			'  "c": {}',
			'}',
		].join('\n');

		format(content, expected);
	});


	test('range with existing indent - tabs', () => {
		const content = [
			'{ "a": {},',
			'|  "b": [null],   ',
			'"c": {}',
			'}|    '
		].join('\n');

		const expected = [
			'{ "a": {},',
			'\t"b": [',
			'\t\tnull',
			'\t],',
			'\t"c": {}',
			'}',
		].join('\n');

		format(content, expected, false);
	});

	test('property range - issue 14623', () => {
		const content = [
			'{ |"a" :| 1,',
			'  "b": 1',
			'}'
		].join('\n');

		const expected = [
			'{ "a": 1,',
			'  "b": 1',
			'}'
		].join('\n');

		format(content, expected, false);
	});
	test('block comment none-line breaking symbols', () => {
		const content = [
			'{ "a": [ 1',
			'/* comment */',
			', 2',
			'/* comment */',
			']',
			'/* comment */',
			',',
			' "b": true',
			'/* comment */',
			'}'
		].join('\n');

		const expected = [
			'{',
			'  "a": [',
			'    1',
			'    /* comment */',
			'    ,',
			'    2',
			'    /* comment */',
			'  ]',
			'  /* comment */',
			'  ,',
			'  "b": true',
			'  /* comment */',
			'}',
		].join('\n');

		format(content, expected);
	});
	test('line comment after none-line breaking symbols', () => {
		const content = [
			'{ "a":',
			'// comment',
			'null,',
			' "b"',
			'// comment',
			': null',
			'// comment',
			'}'
		].join('\n');

		const expected = [
			'{',
			'  "a":',
			'  // comment',
			'  null,',
			'  "b"',
			'  // comment',
			'  : null',
			'  // comment',
			'}',
		].join('\n');

		format(content, expected);
	});

	test('line comment, enforce line comment ', () => {
		const content = [
			'{"settings": // This is some text',
			'{',
			'"foo": 1',
			'}',
			'}'
		].join('\n');

		const expected = [
			'{',
			'  "settings": // This is some text',
			'  {',
			'    "foo": 1',
			'  }',
			'}'
		].join('\n');

		format(content, expected);
	});

	test('random content', () => {
		const content = [
			'a 1 b 1 3 true'
		].join('\n');

		const expected = [
			'a 1 b 1 3 true',
		].join('\n');

		format(content, expected);
	});

	test('insertFinalNewline', () => {
		const content = [
			'{',
			'}'
		].join('\n');

		const expected = [
			'{}',
			''
		].join('\n');

		format(content, expected, undefined, true);
	});

	function formatRange(content: string, range: Range, extraOptions: Partial<FormattingOptions> = {}) {
		const edits = Formatter.format(content, range, { tabSize: 2, insertSpaces: true, insertFinalNewline: true, eol: '\n', ...extraOptions });
		return { edits, text: applyEdits(content, edits) };
	}

	test('insertFinalNewline - range in middle of document', () => {
		const midDoc = '{\n  "a": 1,   \n  "b": 2\n}\n';
		const midRange: Range = { offset: 2, length: 12 }; // '  "a": 1,   '
		const crlfDoc = '{\r\n  "a": 1,   \r\n  "b": 2\r\n}\r\n';
		const crlfArray = '[\r\n  1,  \r\n  2\r\n]';

		for (const keepLines of [false, true]) {
			const opts = { keepLines };
			assert.strictEqual(formatRange(midDoc, midRange, opts).text, '{\n  "a": 1,\n  "b": 2\n}\n');
			assert.strictEqual(formatRange(crlfDoc, { offset: 3, length: 12 }, opts).text, '{\r\n  "a": 1,\r\n  "b": 2\r\n}\r\n');
			assert.strictEqual(formatRange(crlfDoc, { offset: 3, length: 13 }, opts).text, '{\r\n  "a": 1,\r\n  "b": 2\r\n}\r\n');
			assert.strictEqual(formatRange('1\r\n', { offset: 0, length: 2 }, opts).text, '1\r\n');
			assert.strictEqual(formatRange(crlfArray, { offset: 3, length: 7 }, opts).text, '[\r\n  1,\r\n  2\r\n]');
			assert.strictEqual(formatRange('1 // comment\r\n', { offset: 0, length: 13 }, opts).text, '1 // comment\r\n');
			assert.strictEqual(formatRange('1 /* x */  \r\n', { offset: 0, length: 12 }, opts).text, '1 /* x */\r\n');
		}

		const beforeFinalEol = '{\n  "a": 1\n}  \n';
		assert.strictEqual(formatRange(beforeFinalEol, { offset: 0, length: 14 }).text, '{\n  "a": 1\n}\n');

		const singleLine = '{"a": 1}';
		assert.strictEqual(formatRange(singleLine, { offset: 1, length: 6 }).text, '{"a": 1}');
	});

	test('insertFinalNewline - range reaching end of document', () => {
		const noEol = '{\n  "a": 1\n}';
		assert.strictEqual(formatRange(noEol, { offset: 0, length: noEol.length }).text, '{\n  "a": 1\n}\n');
		assert.strictEqual(formatRange(noEol, { offset: 0, length: noEol.length }, { keepLines: true }).text, '{\n  "a": 1\n}\n');
		assert.strictEqual(formatRange(noEol, { offset: 2, length: noEol.length - 2 }).text, '{\n  "a": 1\n}\n');

		const trailingSpaces = '{\n  "a": 1\n}  ';
		assert.strictEqual(formatRange(trailingSpaces, { offset: 0, length: trailingSpaces.length }).text, '{\n  "a": 1\n}\n');

		const withEol = '{\n  "a": 1\n}\n';
		const idempotent = formatRange(withEol, { offset: 0, length: withEol.length });
		assert.deepStrictEqual(idempotent.edits, []);
		assert.strictEqual(idempotent.text, withEol);

		const spacesAfterEol = '{\n  "a": 1\n}\n  ';
		assert.strictEqual(formatRange(spacesAfterEol, { offset: 0, length: 13 }).text, '{\n  "a": 1\n}\n');

		const emptyRangeAtEnd = formatRange(noEol, { offset: noEol.length, length: 0 });
		assert.deepStrictEqual(emptyRangeAtEnd.edits, []);

		const invalidContent = 'foo';
		const invalidResult = formatRange(invalidContent, { offset: 0, length: invalidContent.length });
		assert.deepStrictEqual(invalidResult.edits, []);
	});


	// tests added for the keepLines feature

	test('adjust the indentation of a one-line array', () => {
		const content = [
			'{ "array": [1,2,3]',
			'}'
		].join('\n');

		const expected = [
			'{ "array": [ 1, 2, 3 ]',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjust the indentation of a multi-line array', () => {
		const content = [
			'{"array":',
			' [1,2,',
			' 3]',
			'}'
		].join('\n');

		const expected = [
			'{ "array":',
			'  [ 1, 2,',
			'    3 ]',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjust the identation of a one-line object', () => {
		const content = [
			'{"settings": // This is some text',
			'{"foo": 1}',
			'}'
		].join('\n');

		const expected = [
			'{ "settings": // This is some text',
			'  { "foo": 1 }',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('multiple line breaks are kept', () => {
		const content = [
			'{"settings":',
			'',
			'',
			'',
			'{"foo": 1}',
			'}'
		].join('\n');

		const expected = [
			'{ "settings":',
			'',
			'',
			'',
			'  { "foo": 1 }',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjusting multiple line breaks and a block comment, line breaks are kept', () => {
		const content = [
			'{"settings":',
			'',
			'',
			'{"foo": 1} /* this is a multiline',
			'comment */',
			'}'
		].join('\n');

		const expected = [
			'{ "settings":',
			'',
			'',
			'  { "foo": 1 } /* this is a multiline',
			'comment */',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('colon is kept on its own line', () => {
		const content = [
			'{"settings"',
			':',
			'{"foo"',
			':',
			'1}',
			'}'
		].join('\n');

		const expected = [
			'{ "settings"',
			'  :',
			'  { "foo"',
			'    :',
			'    1 }',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjusting the indentation of a nested multi-line array', () => {
		const content = [
			'{',
			'',
			'{',
			'',
			'"array"   : [1, 2',
			'3, 4]',
			'}',
			'}'
		].join('\n');

		const expected = [
			'{',
			'',
			'  {',
			'',
			'    "array": [ 1, 2',
			'      3, 4 ]',
			'  }',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjusting the indentation for a series of empty arrays or objects', () => {
		const content = [
			'{',
			'',
			'}',
			'',
			'{',
			'[',
			']',
			'}'
		].join('\n');

		const expected = [
			'{',
			'',
			'}',
			'',
			'{',
			'  [',
			'  ]',
			'}'
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjusting the indentation for a series of multiple empty lines at the end', () => {
		const content = [
			'{',
			'}',
			'',
			'',
			''
		].join('\n');

		const expected = [
			'{',
			'}',
			'',
			'',
			''
		].join('\n');

		format(content, expected, true, false, true);
	});

	test('adjusting the indentation for comments on separate lines', () => {
		const content = [
			'',
			'',
			'',
			'   // comment 1',
			'',
			'',
			'',
			'  /* comment 2 */',
			'const'
		].join('\n');

		const expected = [

			'',
			'',
			'',
			'// comment 1',
			'',
			'',
			'',
			'/* comment 2 */',
			'const'
		].join('\n');

		format(content, expected, true, false, true);
	});
});
