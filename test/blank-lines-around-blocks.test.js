import rule from '../src/rules/blank-lines-around-blocks.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('blank-lines-around-blocks', rule, {
  valid: [
    // The first and last statements of a block need no blank line.
    'const run = () => {\n  if (ready) {\n    start();\n  }\n};',
    'const total = 1;\nconst count = 2;',

    // An object literal, or a call over several lines that ends in `)`, isn't a block.
    "const options = {\n  theme: 'night',\n};\nrender(options);",
    'configure(\n  first,\n  second,\n);\nstart();',

    // The comment above a block belongs to it.
    'start();\n\n// Wait until it is ready.\nif (ready) {\n  go();\n}',

    // So do its decorators, even before `export`.
    "setup();\n\n@Component('main-menu')\nexport class MainMenu {\n  open() {}\n}",
    'class Clock {\n  tick() {\n    return 1;\n  }\n\n  tock() {\n    return 2;\n  }\n}',
  ],
  invalid: [
    {
      code: 'const ready = true;\nif (ready) {\n  start();\n}\nfinish();',
      output: 'const ready = true;\n\nif (ready) {\n  start();\n}\n\nfinish();',
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      // A call with a trailing callback is a block.
      code: 'const items = [1];\nitems.forEach((item) => {\n  use(item);\n});\nfinish();',
      output: 'const items = [1];\n\nitems.forEach((item) => {\n  use(item);\n});\n\nfinish();',
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      // The blank line goes above the block's comment.
      code: 'start();\n// Wait until it is ready.\nif (ready) {\n  go();\n}',
      output: 'start();\n\n// Wait until it is ready.\nif (ready) {\n  go();\n}',
      errors: [{ messageId: 'before' }],
    },
    {
      // Class members are set apart the same way.
      code: 'class Clock {\n  tick() {\n    return 1;\n  }\n  tock() {\n    return 2;\n  }\n}',
      output: 'class Clock {\n  tick() {\n    return 1;\n  }\n\n  tock() {\n    return 2;\n  }\n}',
      errors: [{ messageId: 'after' }, { messageId: 'before' }],
    },
  ],
});
