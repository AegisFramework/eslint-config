import rule from '../src/rules/no-space-before-signature-parameters.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('no-space-before-signature-parameters', rule, {
  valid: [
    'interface Store {\n  save(key: string): void;\n}',
    'type Store = {\n  save(key: string): void;\n};',
    'interface Store {\n  load?(): string;\n  get<T>(key: string): T;\n  [Symbol.iterator](): Iterator<string>;\n}',
  ],
  invalid: [
    {
      code: 'interface Store {\n  save (key: string): void;\n}',
      output: 'interface Store {\n  save(key: string): void;\n}',
      errors: [{ messageId: 'space' }],
    },
    {
      code: 'type Store = {\n  load? (): string;\n};',
      output: 'type Store = {\n  load?(): string;\n};',
      errors: [{ messageId: 'space' }],
    },
    {
      code: 'interface Store {\n  get<T> (key: string): T;\n}',
      output: 'interface Store {\n  get<T>(key: string): T;\n}',
      errors: [{ messageId: 'space' }],
    },
    {
      code: 'interface Store {\n  [Symbol.iterator] (): Iterator<string>;\n}',
      output: 'interface Store {\n  [Symbol.iterator](): Iterator<string>;\n}',
      errors: [{ messageId: 'space' }],
    },
  ],
});
