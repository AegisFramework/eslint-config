import rule from '../src/rules/blank-line-before-comments.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('blank-line-before-comments', rule, {
  valid: [
    'start();\n\n// Then stop.\nstop();',

    // The first thing in a block or list sits right below the bracket.
    'const run = () => {\n  // Starts here.\n  start();\n};',
    "const options = {\n  // Shown in the title bar.\n  name: 'a',\n};",
    'const noop = () => {\n  // Nothing to do.\n};',
    "switch (mode) {\n  case 'adv':\n    // One line at a time.\n    show();\n    break;\n}",

    // A comment that goes on from the one above.
    'start();\n\n// The first line.\n// The second line.\nstop();',

    // Inside an expression: a chain, a condition, a union.
    'promise\n  .then(load)\n  // Then show it.\n  .then(show);',
    'const ready = loaded\n  // And on screen.\n  && shown;',
    "type Mode =\n  | 'adv'\n  // A page of lines.\n  | 'nvl';",

    // A comment at the end of a line of code, or before code on its own line.
    'start(); // Now.\n\nstop();',
    'const list = [\n  first,\n  /** The second. */ second,\n];',
  ],
  invalid: [
    {
      code: 'start();\n// Then stop.\nstop();',
      output: 'start();\n\n// Then stop.\nstop();',
      errors: [{ messageId: 'before', line: 2 }],
    },
    {
      code: "const rules = {\n  semi: 'error',\n  // Single quotes, unless the text has one.\n  quotes: 'error',\n};",
      output: "const rules = {\n  semi: 'error',\n\n  // Single quotes, unless the text has one.\n  quotes: 'error',\n};",
      errors: [{ messageId: 'before' }],
    },
    {
      code: 'const SIZES = [\n  1,\n  // The default.\n  2,\n];',
      output: 'const SIZES = [\n  1,\n\n  // The default.\n  2,\n];',
      errors: [{ messageId: 'before' }],
    },
    {
      // Only the first line of a comment needs one.
      code: 'start();\n// The first line.\n// The second line.\nstop();',
      output: 'start();\n\n// The first line.\n// The second line.\nstop();',
      errors: [{ messageId: 'before', line: 2 }],
    },
    {
      // A comment at the end of the line above doesn't count.
      code: 'start(); // Now.\n// Then stop.\nstop();',
      output: 'start(); // Now.\n\n// Then stop.\nstop();',
      errors: [{ messageId: 'before', line: 2 }],
    },
    {
      code: 'const first = 1;\n/* The second. */\nconst second = 2;',
      output: 'const first = 1;\n\n/* The second. */\nconst second = 2;',
      errors: [{ messageId: 'before' }],
    },
    {
      code: "class Player {\n  name = '';\n  // In seconds.\n  time = 0;\n}",
      output: "class Player {\n  name = '';\n\n  // In seconds.\n  time = 0;\n}",
      errors: [{ messageId: 'before' }],
    },
    {
      code: "switch (mode) {\n  case 'adv':\n    show();\n    break;\n  // A page of lines.\n  case 'nvl':\n    list();\n}",
      output: "switch (mode) {\n  case 'adv':\n    show();\n    break;\n\n  // A page of lines.\n  case 'nvl':\n    list();\n}",
      errors: [{ messageId: 'before' }],
    },
    {
      code: 'run(\n  first,\n  // The fallback.\n  second,\n);',
      output: 'run(\n  first,\n\n  // The fallback.\n  second,\n);',
      errors: [{ messageId: 'before' }],
    },
    {
      // Above a decorator that comes before `export`.
      code: "const NAME = 'main-menu';\n// The menu.\n@Component(NAME)\nexport class MainMenu {}",
      output: "const NAME = 'main-menu';\n\n// The menu.\n@Component(NAME)\nexport class MainMenu {}",
      errors: [{ messageId: 'before' }],
    },
    {
      // After the last item of a list, or of the file.
      code: "const NAMES = [\n  'a',\n  // 'b' is gone.\n];",
      output: "const NAMES = [\n  'a',\n\n  // 'b' is gone.\n];",
      errors: [{ messageId: 'before' }],
    },
    {
      code: 'start();\n// The end.\n',
      output: 'start();\n\n// The end.\n',
      errors: [{ messageId: 'before' }],
    },
  ],
});
