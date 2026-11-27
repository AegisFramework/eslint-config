import { builtinModules } from 'node:module';

import { startsItsLine } from '../source-lines.js';

/**
 * Imports come in three groups, with a blank line between groups:
 *
 * 1. what the runtime provides: Node's modules (`node:fs`, `path`) and
 *    Bun's (`bun:test`);
 * 2. packages (`@aegis-framework/pandora`, `typescript-eslint`);
 * 3. the project's own files, the farthest first (`../../x`, then `../x`,
 *    then `./x`), with the files of each directory together.
 *
 * A project that imports its own files through an alias (`@/lib/dates`,
 * `~/components/card`) names the alias's prefix in the `projectPrefixes`
 * option, so those imports count as the project's files and come first in
 * their group: they point from the project's root, the farthest of all.
 *
 * Each group is sorted alphabetically, and so are the names inside each
 * `{ ... }`. A comment written directly above an import moves with it.
 *
 * An import that only runs a module (`import './happy-dom'`) stays where it
 * is: modules can depend on running in that order, so the imports above and
 * below it are grouped and sorted separately.
 */

const RUNTIME = 0;
const PACKAGE = 1;
const PROJECT = 2;

const BUILTINS = new Set(builtinModules);

const DEFAULT_OPTIONS = { projectPrefixes: [] };

/** Whether an import names one of the project's files through an alias such as `@/`. */
const isAliased = (specifier, options) => options.projectPrefixes.some((prefix) => specifier.startsWith(prefix));

const groupOf = (specifier, options) => {
  if (isAliased(specifier, options)) {
    return PROJECT;
  }

  if (specifier.startsWith('node:') || specifier === 'bun' || specifier.startsWith('bun:') || BUILTINS.has(specifier) || BUILTINS.has(specifier.split('/')[0])) {
    return RUNTIME;
  }

  if (specifier.startsWith('.') || specifier.startsWith('/')) {
    return PROJECT;
  }

  return PACKAGE;
};

const compareText = (first, second) => {
  const lowerFirst = first.toLowerCase();
  const lowerSecond = second.toLowerCase();

  if (lowerFirst !== lowerSecond) {
    return lowerFirst < lowerSecond ? -1 : 1;
  }

  if (first !== second) {
    return first < second ? -1 : 1;
  }

  return 0;
};

/**
 * Where a project file sits: how many directories up it is, the directory
 * below that, and its name. `../lib/types/roles` is 1 up, in `lib/types`,
 * named `roles`. An aliased import (`@/lib/dates`) starts at the project's
 * root, so it counts as farther up than any relative one.
 */
const placeOf = (specifier, options) => {
  const prefix = options.projectPrefixes.find((candidate) => specifier.startsWith(candidate));

  if (prefix !== undefined) {
    const rest = specifier.slice(prefix.length).split('/');

    return { up: Infinity, directory: rest.slice(0, -1).join('/'), name: rest[rest.length - 1] ?? '' };
  }

  const segments = specifier.split('/').filter((segment) => segment !== '.');
  let up = 0;

  while (segments[up] === '..') {
    up++;
  }

  const rest = segments.slice(up);

  return { up, directory: rest.slice(0, -1).join('/'), name: rest[rest.length - 1] ?? '' };
};

const compareImports = (first, second, options) => {
  const firstSpecifier = first.source.value;
  const secondSpecifier = second.source.value;
  const group = groupOf(firstSpecifier, options) - groupOf(secondSpecifier, options);

  if (group !== 0) {
    return group;
  }

  if (groupOf(firstSpecifier, options) === PROJECT) {
    const firstPlace = placeOf(firstSpecifier, options);
    const secondPlace = placeOf(secondSpecifier, options);

    if (firstPlace.up !== secondPlace.up) {
      return firstPlace.up > secondPlace.up ? -1 : 1;
    }

    const byDirectory = compareText(firstPlace.directory, secondPlace.directory);

    if (byDirectory !== 0) {
      return byDirectory;
    }
  }

  const bySpecifier = compareText(firstSpecifier, secondSpecifier);

  if (bySpecifier !== 0) {
    return bySpecifier;
  }

  // The same module twice: values before types.
  return (first.importKind === 'type' ? 1 : 0) - (second.importKind === 'type' ? 1 : 0);
};

const nameOf = (specifier) => {
  const imported = specifier.imported;

  return imported.type === 'Identifier' ? imported.name : imported.value;
};

const isSideEffectImport = (node) => node.specifiers.length === 0;

/**
 * The imports that can be ordered together: runs of imports with nothing
 * else between them, split at the imports that only run a module.
 */
const sortableRuns = (body) => {
  const runs = [];
  let run = [];

  const close = () => {
    if (run.length > 0) {
      runs.push(run);
    }

    run = [];
  };

  for (const node of body) {
    if (node.type !== 'ImportDeclaration' || isSideEffectImport(node)) {
      close();
      continue;
    }

    run.push(node);
  }

  close();

  return runs;
};

export default {
  meta: {
    type: 'layout',
    fixable: 'code',
    docs: {
      description: 'Group imports (the runtime\'s modules, packages, the project\'s files) with a blank line between groups, and sort them',
    },
    messages: {
      order: 'Order the imports: the runtime\'s modules, then packages, then the project\'s files (farthest first, by directory), each group sorted and a blank line between groups.',
      comments: 'Order the imports: the runtime\'s modules, then packages, then the project\'s files, a blank line between groups. Move the comment that isn\'t right above an import first, so the fix knows where it goes.',
      names: 'Sort the names in this import alphabetically.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          projectPrefixes: {
            description: 'Prefixes of the aliases the project imports its own files through, such as `@/` or `~/`.',
            type: 'array',
            items: { type: 'string', minLength: 1 },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [DEFAULT_OPTIONS],
  },

  create(context) {
    const sourceCode = context.sourceCode;
    const [options] = context.options;

    const checkNames = (node) => {
      const named = node.specifiers.filter((specifier) => specifier.type === 'ImportSpecifier');
      const sorted = [...named].sort((first, second) => compareText(nameOf(first), nameOf(second)));

      if (named.every((specifier, index) => specifier === sorted[index])) {
        return;
      }

      const first = named[0];
      const last = named[named.length - 1];

      const commented = sourceCode.getAllComments()
        .some((comment) => comment.range[0] > first.range[0] && comment.range[1] < last.range[1]);

      context.report({
        node,
        messageId: 'names',
        fix: commented
          ? null
          : (fixer) => named.map((specifier, index) => fixer.replaceText(specifier, sourceCode.getText(sorted[index]))),
      });
    };

    /**
     * An import with the comments that belong to it: those directly above
     * it, on lines of their own, and one after it on its last line.
     */
    const itemOf = (node) => {
      let start = node.range[0];
      let line = node.loc.start.line;
      const above = sourceCode.getCommentsBefore(node);

      for (let index = above.length - 1; index >= 0; index--) {
        const comment = above[index];

        if (comment.loc.end.line !== line - 1 || !startsItsLine(sourceCode, comment)) {
          break;
        }

        start = comment.range[0];
        line = comment.loc.start.line;
      }

      const after = sourceCode.getCommentsAfter(node).find((comment) => comment.loc.start.line === node.loc.end.line);
      const end = after === undefined ? node.range[1] : after.range[1];

      return { node, start, end, text: sourceCode.text.slice(start, end) };
    };

    /**
     * An import as it's written in its group: one with a comment above it
     * has a blank line above the comment, like any other comment, unless it
     * opens the group.
     */
    const textInGroup = (item, index) => (index > 0 && item.start < item.node.range[0] ? `\n${item.text}` : item.text);

    const checkRun = (run) => {
      const items = run.map(itemOf);
      const sorted = [...items].sort((first, second) => compareImports(first.node, second.node, options));
      const groups = [];

      for (const item of sorted) {
        const group = groupOf(item.node.source.value, options);
        const last = groups[groups.length - 1];

        if (last !== undefined && last.group === group) {
          last.items.push(item);
        } else {
          groups.push({ group, items: [item] });
        }
      }

      const start = items[0].start;
      const end = items[items.length - 1].end;
      const expected = groups.map(({ items: members }) => members.map(textInGroup).join('\n')).join('\n\n');
      const current = sourceCode.text.slice(start, end);

      if (current === expected) {
        return;
      }

      // Every comment in the block must travel with an import, or the fix
      // would drop it.
      const strayComment = sourceCode.getAllComments().some((comment) => comment.range[0] >= start
        && comment.range[1] <= end
        && !items.some((item) => comment.range[0] >= item.start && comment.range[1] <= item.end));

      context.report({
        node: run[0],
        messageId: strayComment ? 'comments' : 'order',
        fix: strayComment ? null : (fixer) => fixer.replaceTextRange([start, end], expected),
      });
    };

    return {
      Program(program) {
        for (const node of program.body) {
          if (node.type === 'ImportDeclaration') {
            checkNames(node);
          }
        }

        for (const run of sortableRuns(program.body)) {
          checkRun(run);
        }
      },
    };
  },
};
