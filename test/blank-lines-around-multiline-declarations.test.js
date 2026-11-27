import rule from '../src/rules/blank-lines-around-multiline-declarations.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('blank-lines-around-multiline-declarations', rule, {
  valid: [
    "const NAME = 'a';\n\nconst options = {\n  name: NAME,\n};\n\nstart(options);",

    // Declarations on one line may sit together.
    'const first = 1;\nconst second = 2;',

    // The first or last statement of a block.
    'const run = () => {\n  const ready = loaded\n    && shown;\n\n  return ready;\n};',

    // The comment above belongs to the declaration.
    "start();\n\n// What it starts with.\nconst options = {\n  name: 'a',\n};",

    // A declaration that is a block is left to blank-lines-around-blocks.
    'const first = 1;\nconst load = () => {\n  start();\n};',
  ],
  invalid: [
    {
      code: 'const before = first();\nconst ready = before\n  && second();\nconst after = third();',
      output: 'const before = first();\n\nconst ready = before\n  && second();\n\nconst after = third();',
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      code: "const NAME = 'a';\nconst options = {\n  name: NAME,\n};\nstart(options);",
      output: "const NAME = 'a';\n\nconst options = {\n  name: NAME,\n};\n\nstart(options);",
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      code: "type Id = string;\ntype Mode =\n  | 'adv'\n  | 'nvl';\ntype Other = number;",
      output: "type Id = string;\n\ntype Mode =\n  | 'adv'\n  | 'nvl';\n\ntype Other = number;",
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      code: 'export const FIRST = 1;\nexport const SIZES = [\n  1,\n  2,\n];',
      output: 'export const FIRST = 1;\n\nexport const SIZES = [\n  1,\n  2,\n];',
      errors: [{ messageId: 'before' }],
    },
    {
      // Class fields too.
      code: "class Store {\n  name = '';\n  options = {\n    path: '/',\n  };\n  size = 0;\n}",
      output: "class Store {\n  name = '';\n\n  options = {\n    path: '/',\n  };\n\n  size = 0;\n}",
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      // The blank line goes above the comment.
      code: "start();\n// What it starts with.\nconst options = {\n  name: 'a',\n};",
      output: "start();\n\n// What it starts with.\nconst options = {\n  name: 'a',\n};",
      errors: [{ messageId: 'before' }],
    },
  ],
});
