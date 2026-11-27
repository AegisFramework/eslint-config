import rule from '../src/rules/control-bodies-on-own-lines.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('control-bodies-on-own-lines', rule, {
  valid: [
    'if (ready) {\n  start();\n}',
    'if (ready) {}',

    // A function may keep a one-line body.
    'items.forEach((item) => { total += item; });',
    'for (const item of items) {\n  use(item);\n}',
  ],
  invalid: [
    {
      code: 'if (ready) { start(); }',
      output: 'if (ready) {\n  start();\n}',
      errors: [{ messageId: 'ownLines' }],
    },
    {
      code: 'if (ready) {\n  start();\n} else { stop(); }',
      output: 'if (ready) {\n  start();\n} else {\n  stop();\n}',
      errors: [{ messageId: 'ownLines' }],
    },
    {
      code: 'try { run(); } catch (error) { report(error); }',
      output: 'try {\n  run();\n} catch (error) {\n  report(error);\n}',
      errors: [{ messageId: 'ownLines' }, { messageId: 'ownLines' }],
    },
    {
      // Nested bodies keep their indentation.
      code: 'const run = () => {\n  while (busy) { wait(); }\n};',
      output: 'const run = () => {\n  while (busy) {\n    wait();\n  }\n};',
      errors: [{ messageId: 'ownLines' }],
    },
  ],
});
