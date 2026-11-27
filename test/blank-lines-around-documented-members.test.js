import rule from '../src/rules/blank-lines-around-documented-members.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('blank-lines-around-documented-members', rule, {
  valid: [
    'interface Options {\n  /** The color theme. */\n  theme: string;\n\n  /** The size in pixels. */\n  size: number;\n}',

    // Members without doc comments may sit together.
    'interface Point {\n  x: number;\n  y: number;\n}',

    // A plain comment isn't a doc comment.
    'interface Point {\n  // Across\n  x: number;\n  y: number;\n}',
  ],
  invalid: [
    {
      code: 'interface Options {\n  /** The color theme. */\n  theme: string;\n  /** The size in pixels. */\n  size: number;\n}',
      output: 'interface Options {\n  /** The color theme. */\n  theme: string;\n\n  /** The size in pixels. */\n  size: number;\n}',
      errors: [{ messageId: 'after' }, { messageId: 'before' }],
    },
    {
      code: "const options = {\n  name: 'a',\n  /** Shown first. */\n  title: 'b',\n  size: 1,\n};",
      output: "const options = {\n  name: 'a',\n\n  /** Shown first. */\n  title: 'b',\n\n  size: 1,\n};",
      errors: [{ messageId: 'before' }, { messageId: 'after' }],
    },
    {
      // Constructor parameters count as members.
      code: 'class Store {\n  constructor(\n    /** Where it saves. */\n    private path: string,\n    private name: string,\n  ) {}\n}',
      output: 'class Store {\n  constructor(\n    /** Where it saves. */\n    private path: string,\n\n    private name: string,\n  ) {}\n}',
      errors: [{ messageId: 'after' }],
    },
    {
      code: 'enum Color {\n  Red,\n  /** The default. */\n  Blue,\n}',
      output: 'enum Color {\n  Red,\n\n  /** The default. */\n  Blue,\n}',
      errors: [{ messageId: 'before' }],
    },
  ],
});
