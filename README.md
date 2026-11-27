# @aegis-framework/eslint-config

The house formatting shared by every Aegis Framework project, in one place. It's a flat-config entry for ESLint 9 and 10: the formatting rules of [`@stylistic/eslint-plugin`](https://eslint.style), plus nine rules @stylistic doesn't have. `eslint --fix` applies almost all of it.

## Install

```bash
bun add --dev eslint @aegis-framework/eslint-config
```

## Use it

```js
// eslint.config.js
import houseStyle from '@aegis-framework/eslint-config';

export default [
  ...houseStyle,
];
```

That checks every `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts` and `.tsx` file. It registers @stylistic as `@stylistic` and this package's rules as `house`, so don't register @stylistic again under the same name.

### With TypeScript

The config doesn't choose a parser. TypeScript files need one, such as typescript-eslint's:

```js
// eslint.config.js
import houseStyle from '@aegis-framework/eslint-config';
import tseslint from 'typescript-eslint';

export default [
  ...tseslint.configs.recommended,
  ...houseStyle,
];
```

### Options

Two rules take options, for projects whose code is laid out differently:

```js
export default [
  ...houseStyle,
  {
    rules: {
      // Imports through an alias (`@/lib/dates`) are the project's own files.
      'house/sorted-imports': ['error', { projectPrefixes: ['@/'] }],

      // The project's factories, and the classes whose instances are values.
      'house/constants-at-the-top': ['error', {
        factoryPattern: '^(create|define|build)',
        valueClasses: ['Map', 'Set', 'URL', 'Date'],
      }],
    },
  },
];
```

### Only the rules

`FORMATTING` holds the rule settings and `plugin` the house rules, for a project that builds its own entry (other files, other globals):

```js
import stylistic from '@stylistic/eslint-plugin';
import { FORMATTING, plugin } from '@aegis-framework/eslint-config';

export default [
  {
    files: ['src/**/*.ts'],
    plugins: { '@stylistic': stylistic, house: plugin },
    rules: FORMATTING,
  },
];
```

## What it asks for

- **2-space indentation**, no tabs, no trailing spaces, one blank line at most, and a newline at the end of the file.
- **No space before any parenthesis:** `run()`, `function load()`, `render(): void` in an interface. An `async` arrow keeps its space: `async () => {}`.
- **Single quotes and semicolons.**
- **Lists:** `{ a }`, `[a]`. Once a list spans lines, one item per line with a trailing comma.
- **A continued line starts with its operator** (`&& ready`, `+ 'more text'`) or its dot (`.then()`).
- **Braces on every `if`, `else` and loop**, with the body on its own lines.
- **A blank line before and after every block** and every declaration over several lines, around every documented member, and above every comment on a line of its own (unless it's the first thing in its block or list).
- **Arrow functions**, unless a function has to be a `function`.
- **Constants at the top of their file**, in uppercase snake case.
- **Imports in three groups**, sorted, with a blank line between groups.

The settings are in [`src/formatting.js`](src/formatting.js), grouped and commented.

## The house rules

Each rule's file in [`src/rules/`](src/rules) explains what it asks for and why.

| Rule | What it asks for | Fixes |
| :--- | :--- | :--- |
| `house/blank-line-before-comments` | A blank line above every comment on a line of its own, so it starts a new paragraph for the statement, property or list item below it. Not when it's the first thing in its block or list, when it goes on from the comment above it, or when it sits inside an expression (above the `.then()` of a chain, the `&&` of a condition or the `\|` of a union). A comment after a list's last item gets one too. | Yes |
| `house/blank-lines-around-blocks` | A blank line before and after every block: an `if`, loop, `switch` or `try`, and any statement whose last line starts with the brace that closes a block (a function, a class, a call with a trailing callback). Not before the first statement of a block or after the last. The comment above a block belongs to it, so the blank line goes above the comment. | Yes |
| `house/blank-lines-around-documented-members` | A blank line around every member with a `/** … */` comment, in classes, interfaces, objects, enums, type literals and constructor parameters. | Yes |
| `house/blank-lines-around-multiline-declarations` | A blank line before and after every declaration over several lines, like a block: a `const` whose value is a condition, an object or a call that spans lines, a `type` alias, a class field. Declarations on one line may sit together. The comment above a declaration belongs to it. | Yes |
| `house/constants-at-the-top` | Module-level values (literals, lists, lookup tables, sets the file fills…) right below the imports, named in uppercase snake case: `const MAX_RETRY_COUNT = 3;`. Not functions, classes, aliases, instances or what a factory returns. A constant that needs a function of the file, or what code running at load fills, stays below it. | Renames (not exported names) and moves |
| `house/control-bodies-on-own-lines` | The body of an `if`, `else`, loop or `try` on its own lines, not `if (ready) { start(); }`. | Yes |
| `house/no-space-before-signature-parameters` | No space before an interface method's parameters: `save(key: string): void;`. @stylistic checks every other kind of function. | Yes |
| `house/prefer-arrow-functions` | `const load = () => {}`, not `function load() {}`. A `function` stays for generators, overloads, assertion functions and functions that use their own `this`, `arguments` or `new.target`, or are called with `new`. Methods stay methods. | When it's safe: not when something above uses the function |
| `house/sorted-imports` | Three groups with a blank line between them: the runtime's modules (`node:fs`, `bun:test`), packages, then the project's files, farthest first. Each group sorted, and the names inside `{ … }` too. A comment right above an import moves with it, and an import that only runs a module (`import './setup.js'`) stays put. | Yes |

## Work on it

```bash
bun install
bun test        # every rule's cases, and the whole config on a sample file
bun run lint    # the package checks itself with its own rules
```

A change to a rule comes with test cases in `test/<rule>.test.js`: the code it accepts, and what it rewrites the rest into.
