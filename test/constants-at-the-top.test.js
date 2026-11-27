import rule from '../src/rules/constants-at-the-top.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('constants-at-the-top', rule, {
  valid: [
    "import { join } from 'node:path';\n\nconst MAX_RETRY_COUNT = 3;\n\nexport const retry = () => join(String(MAX_RETRY_COUNT));",

    // Not constants: functions, classes, aliases, factories, instances, objects of functions, destructuring.
    'const add = (first, second) => first + second;',
    'const Model = class {};',
    'const app = Application.default;',
    'const store = createStore();',
    'const server = new Server();',
    'const handlers = {\n  open() {},\n};',
    'const { join } = path;',

    // A constant that needs a function of the file stays below it.
    'const double = (value) => value * 2;\n\nconst TWICE = double(2);',

    // So does one that reads what code running at load fills.
    "const NAMES = new Set();\n\nfor (const name of ['a']) {\n  NAMES.add(name);\n}\n\nconst COPY = new Set(NAMES);",

    // Types may sit among the constants.
    'const LIMIT = 3;\n\ntype Limit = typeof LIMIT;\n\nconst MINIMUM = 1;',
    {
      // A project's own factories.
      code: 'const store = buildStore();',
      options: [{ factoryPattern: '^build' }],
    },
  ],
  invalid: [
    {
      code: 'const maxRetryCount = 3;\n\nexport const retry = () => maxRetryCount;',
      output: 'const MAX_RETRY_COUNT = 3;\n\nexport const retry = () => MAX_RETRY_COUNT;',
      errors: [{ messageId: 'name', data: { name: 'maxRetryCount', suggestion: 'MAX_RETRY_COUNT' } }],
    },
    {
      // An accumulator counts.
      code: 'const seen = new Set();\n\nexport const visit = (name) => seen.add(name);',
      output: 'const SEEN = new Set();\n\nexport const visit = (name) => SEEN.add(name);',
      errors: [{ messageId: 'name' }],
    },
    {
      // Shorthand properties keep their key.
      code: "const name = 'x';\n\nuse({ name });",
      output: "const NAME = 'x';\n\nuse({ name: NAME });",
      errors: [{ messageId: 'name' }],
    },
    {
      // Other files use an exported name, so it's renamed by hand.
      code: 'export const maxRetryCount = 3;',
      output: null,
      errors: [{ messageId: 'name' }],
    },
    {
      code: "import { join } from 'node:path';\n\nexport const run = () => join(ROOT);\n\nconst ROOT = '/srv';\n",
      output: "import { join } from 'node:path';\n\nconst ROOT = '/srv';\n\nexport const run = () => join(ROOT);\n\n",
      errors: [{ messageId: 'place' }],
    },
    {
      // A project's own value classes.
      code: 'const start = new Date(0);',
      output: 'const START = new Date(0);',
      options: [{ valueClasses: ['Date'] }],
      errors: [{ messageId: 'name' }],
    },
    {
      // By default, a call that isn't a factory gives a value.
      code: 'const store = buildStore();',
      output: 'const STORE = buildStore();',
      errors: [{ messageId: 'name' }],
    },
  ],
});
