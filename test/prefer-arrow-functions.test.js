import rule from '../src/rules/prefer-arrow-functions.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('prefer-arrow-functions', rule, {
  valid: [
    'const add = (first: number, second: number): number => first + second;',

    // What an arrow function can't do.
    'function* walk() {\n  yield 1;\n}',
    'function pick(value: string): string;\nfunction pick(value: number): number;\nfunction pick(value: string | number) {\n  return value;\n}',
    "function check(value: unknown): asserts value is string {\n  if (typeof value !== 'string') {\n    throw new Error('Not a string');\n  }\n}",
    'function onClick(this: HTMLElement) {\n  return this.id;\n}',
    "element.addEventListener('click', function () {\n  this.remove();\n});",
    'function count() {\n  return arguments.length;\n}',
    'function Point() {}\nconst origin = new Point();',
    'globalThis.Image = function () {};',

    // Methods stay methods.
    'class Clock {\n  tick() {\n    return 1;\n  }\n}',
    'const clock = {\n  tick() {\n    return 1;\n  },\n};',
  ],
  invalid: [
    {
      code: 'export function interpolate(from: number, to: number, progress: number): number {\n  return from + (to - from) * progress;\n}',
      output: 'export const interpolate = (from: number, to: number, progress: number): number => {\n  return from + (to - from) * progress;\n};',
      errors: [{ messageId: 'declaration' }],
    },
    {
      code: 'async function load<T>(url: string): Promise<T> {\n  return (await fetch(url)).json();\n}',
      output: 'const load = async <T>(url: string): Promise<T> => {\n  return (await fetch(url)).json();\n};',
      errors: [{ messageId: 'declaration' }],
    },
    {
      // In a .tsx file, `<T>(` would read as JSX.
      code: 'async function load<T>(url: string): Promise<T> {\n  return (await fetch(url)).json();\n}',
      output: 'const load = async <T,>(url: string): Promise<T> => {\n  return (await fetch(url)).json();\n};',
      filename: 'example.tsx',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      errors: [{ messageId: 'declaration' }],
    },
    {
      code: 'items.map(function (item) {\n  return item * 2;\n});',
      output: 'items.map((item) => {\n  return item * 2;\n});',
      errors: [{ messageId: 'expression' }],
    },
    {
      // A `const` can't be used above its line, so the function has to move first.
      code: 'const value = compute();\n\nfunction compute() {\n  return 1;\n}',
      output: null,
      errors: [{ messageId: 'declarationUsedAbove' }],
    },
    {
      code: 'export default function () {\n  return 1;\n}',
      output: null,
      errors: [{ messageId: 'defaultExport' }],
    },
  ],
});
