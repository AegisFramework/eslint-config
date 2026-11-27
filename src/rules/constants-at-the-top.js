import { firstLineWithComments } from '../source-lines.js';

/**
 * Constants go at the top of their file, right below the imports (or the
 * `require()`s of a CommonJS file), named in
 * uppercase snake case: `const MAX_RETRY_COUNT = 3;`.
 *
 * A constant is a module-level `const` holding data the file keeps: a
 * literal, an array or object, a set or map (an accumulator counts), a
 * regular expression or URL, a path, or a value computed once when the
 * module loads. Not constants: functions
 * and classes (even as `const`s), another name for an existing object
 * (`const app = Application.default`, `const RealAudio = globalThis.Audio`),
 * an object whose own properties are functions (a plugin, a table of
 * handlers), an instance of a class other than those (`new BrowserWindow()`),
 * what a factory hands back (`createStore()`, `defineRPC()`, `require()`),
 * destructuring, and a PascalCase name built by a call, which is a class
 * made by a factory.
 *
 * Type declarations may sit among the constants, since they don't run. A
 * constant whose value needs a function or class of the file while the
 * module loads stays below it: a `const` can't be used before its line runs.
 * So does one that reads anything of the file below code that runs while the
 * module loads (a loop filling a set, a call), which could change it.
 *
 * The fix renames a constant that isn't exported (and every use of it in the
 * file), and moves constants up. An exported constant is renamed by hand,
 * since other files use its name.
 *
 * Options, for a project whose factories or value classes have other names:
 * - `factoryPattern`: a regular expression matched against the name of the
 *   function a value comes from; a match means the value is an object to work
 *   with, not a constant. Default: `^(require|create|define|make)|Require`.
 * - `valueClasses`: the classes whose instances are values (`new Set()`).
 *   Default: `Map`, `RegExp`, `Set`, `URL`, `WeakMap`, `WeakSet`.
 */

const DEFAULT_OPTIONS = {
  factoryPattern: '^(require|create|define|make)|Require',
  valueClasses: ['Map', 'RegExp', 'Set', 'URL', 'WeakMap', 'WeakSet'],
};

const unwrap = (node) => (['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'ChainExpression', 'AwaitExpression'].includes(node?.type)
  ? unwrap(node.expression ?? node.argument)
  : node);

const isUpperSnakeCase = (name) => /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(name);

const isPascalCase = (name) => /^[A-Z][a-z0-9]+[A-Za-z0-9]*$/.test(name) && !isUpperSnakeCase(name);

/** `readingTimeReferenceSpeed` → `READING_TIME_REFERENCE_SPEED`, `Lab_ImageMap` → `LAB_IMAGE_MAP`. */
const toUpperSnakeCase = (name) => name
  .replace(/^_+/, '')
  .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
  .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
  .replace(/_+/g, '_')
  .toUpperCase();

/** Another name for an existing object: `context`, `Application.default`. */
const isAlias = (node) => {
  const value = unwrap(node);

  return value.type === 'Identifier' || (value.type === 'MemberExpression' && unwrap(value.object).type !== 'MetaProperty');
};

/**
 * Whether a module-level `const` declarator holds a constant (see above).
 * Without types it can't see that a call hands back a function or a class
 * (`hooks.beforeSave.add(…)`, `registry.get('Stamp')`): such a constant
 * keeps its name with an eslint-disable comment saying so.
 */
const isConstant = (declarator, options) => {
  if (declarator.id.type !== 'Identifier' || declarator.init === null) {
    return false;
  }

  const value = unwrap(declarator.init);

  switch (value.type) {
    case 'ArrowFunctionExpression':
    case 'FunctionExpression':
    case 'ClassExpression':
    case 'Identifier':
      return false;

    case 'MemberExpression':
      // `import.meta.dir` is a path; anything else is another name for an object.
      return unwrap(value.object).type === 'MetaProperty';

    case 'NewExpression':
      // A collection (an accumulator counts) or a value; an instance of
      // anything else is an object to work with.
      return value.callee.type === 'Identifier' && options.valueClasses.has(value.callee.name);

    case 'ObjectExpression':
      // An object of functions (a plugin, a table of handlers) has behavior:
      // it's named like the functions it holds.
      return !value.properties.some((property) => property.type === 'Property'
        && (property.method || property.kind !== 'init' || ['ArrowFunctionExpression', 'FunctionExpression'].includes(property.value.type)));

    case 'ConditionalExpression':
      // `ONLY ? describe.only : describe` picks one of two objects.
      return !(isAlias(value.consequent) && isAlias(value.alternate));

    case 'LogicalExpression':
      return !(isAlias(value.left) && isAlias(value.right));

    case 'CallExpression': {
      // A factory (`createStore()`, `defineRPC()`) or a `require()` hands back
      // an object to work with, and `bind()` a function, not a value.
      const callee = value.callee.type === 'MemberExpression' ? value.callee.property : value.callee;

      if (callee.type === 'Identifier' && (options.factoryPattern.test(callee.name) || callee.name === 'bind')) {
        return false;
      }

      return !isPascalCase(declarator.id.name);
    }

    default:
      return true;
  }
};

const isTypeOnly = (statement) => {
  const declaration = statement.type === 'ExportNamedDeclaration' && statement.declaration !== null ? statement.declaration : statement;

  return declaration.type.startsWith('TS') && declaration.type !== 'TSEnumDeclaration'
    || (declaration.type === 'VariableDeclaration' && declaration.declare === true)
    || (statement.type === 'ExportNamedDeclaration' && statement.declaration === null)
    || statement.type === 'ExportAllDeclaration';
};

/** `const path = require('path');`: an import, in a CommonJS file. */
const isRequire = (statement) => {
  if (statement.type !== 'VariableDeclaration') {
    return false;
  }

  return statement.declarations.every((declarator) => {
    let value = unwrap(declarator.init);

    while (value?.type === 'MemberExpression') {
      value = unwrap(value.object);
    }

    return value?.type === 'CallExpression' && value.callee.type === 'Identifier' && value.callee.name === 'require';
  });
};

/** The `const` declarators of a module-level statement, exported or not. */
const constDeclarationOf = (statement) => {
  const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;

  return declaration?.type === 'VariableDeclaration' && declaration.kind === 'const' && declaration.declare !== true ? declaration : null;
};

const isConstantStatement = (statement, options) => {
  const declaration = constDeclarationOf(statement);

  return declaration !== null && declaration.declarations.every((declarator) => isConstant(declarator, options));
};

/**
 * The module-level names a constant's value reads while the module loads.
 * A function stored in the value (`Do: () => …`, a table of handlers) runs
 * later; one that is called right away (`(() => …)()`) or handed to a call
 * (`LIST.map((item) => …)`) runs now, so what it reads counts.
 */
const namesReadAtLoad = (sourceCode, node) => {
  const names = new Set();

  const visit = (current, calledNow) => {
    if (current === null || typeof current !== 'object') {
      return;
    }

    if ((current.type === 'ArrowFunctionExpression' || current.type === 'FunctionExpression') && !calledNow) {
      return;
    }

    if (current.type === 'ClassBody') {
      return;
    }

    if (current.type === 'Identifier') {
      names.add(current.name);
    }

    const isCall = current.type === 'CallExpression' || current.type === 'NewExpression';

    for (const key of sourceCode.visitorKeys[current.type] ?? []) {
      const child = current[key];
      const childCalledNow = isCall && (key === 'callee' || key === 'arguments');

      for (const item of Array.isArray(child) ? child : [child]) {
        if (item !== null && typeof item === 'object' && typeof item.type === 'string') {
          visit(item, childCalledNow);
        }
      }
    }
  };

  visit(node, false);

  return names;
};

/** The names a binding pattern declares: `app` and `BrowserWindow` in `const { app, BrowserWindow } = …`. */
const namesInPattern = (pattern) => {
  switch (pattern?.type) {
    case 'Identifier':
      return [pattern.name];

    case 'ObjectPattern':
      return pattern.properties.flatMap((property) => namesInPattern(property.type === 'RestElement' ? property.argument : property.value));

    case 'ArrayPattern':
      return pattern.elements.flatMap((element) => namesInPattern(element));

    case 'AssignmentPattern':
      return namesInPattern(pattern.left);

    case 'RestElement':
      return namesInPattern(pattern.argument);

    default:
      return [];
  }
};

/** The names a module-level statement declares. */
const declaredNames = (statement) => {
  const declaration = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
    ? statement.declaration
    : statement;

  if (declaration === null || declaration === undefined) {
    return [];
  }

  if (declaration.type === 'VariableDeclaration') {
    return declaration.declarations.flatMap((declarator) => namesInPattern(declarator.id));
  }

  return declaration.id?.name === undefined ? [] : [declaration.id.name];
};

export default {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Put constants at the top of the file, below the imports, named in uppercase snake case',
    },
    messages: {
      name: 'Name the constant `{{name}}` in uppercase snake case: `{{suggestion}}`.',
      place: 'Move the constant `{{name}}` up, right below the imports (and the other constants).',
    },
    schema: [
      {
        type: 'object',
        properties: {
          factoryPattern: {
            description: 'A regular expression for the names of functions whose result is an object to work with, not a constant.',
            type: 'string',
          },
          valueClasses: {
            description: 'The classes whose instances are values, such as `Set` or `URL`.',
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
    const [configured] = context.options;

    const options = {
      factoryPattern: new RegExp(configured.factoryPattern),
      valueClasses: new Set(configured.valueClasses),
    };

    const renameFix = (declarator, suggestion) => {
      const [variable] = sourceCode.getDeclaredVariables(declarator);

      if (variable === undefined) {
        return null;
      }

      const exported = declarator.parent.parent.type === 'ExportNamedDeclaration'
        || variable.references.some((reference) => reference.identifier.parent.type === 'ExportSpecifier');

      const collides = sourceCode.getScope(declarator).set.has(suggestion)
        || variable.references.some((reference) => reference.from.set.has(suggestion));

      if (exported || collides) {
        return null;
      }

      return (fixer) => {
        const identifiers = new Set([...variable.identifiers, ...variable.references.map((reference) => reference.identifier)]);

        return [...identifiers].map((identifier) => {
          const parent = identifier.parent;

          // `{ name }` keeps its key: `{ name: NAME }`.
          if (parent.type === 'Property' && parent.shorthand && parent.value === identifier) {
            return fixer.replaceText(parent, `${identifier.name}: ${suggestion}`);
          }

          const typeAnnotation = identifier.typeAnnotation;

          return typeAnnotation
            ? fixer.replaceTextRange([identifier.range[0], typeAnnotation.range[0]], suggestion)
            : fixer.replaceText(identifier, suggestion);
        });
      };
    };

    return {
      Program(program) {
        const body = program.body;
        const constants = new Set(body.filter((statement) => isConstantStatement(statement, options)));

        // Naming
        for (const statement of constants) {
          for (const declarator of constDeclarationOf(statement).declarations) {
            const name = declarator.id.name;

            if (!isUpperSnakeCase(name)) {
              const suggestion = toUpperSnakeCase(name);

              context.report({
                node: declarator.id,
                messageId: 'name',
                data: { name, suggestion },
                fix: renameFix(declarator, suggestion),
              });
            }
          }
        }

        // Placement: the header is the imports, the constants and the types
        // above the first other statement.
        let headerEnd = -1;

        while (headerEnd + 1 < body.length) {
          const next = body[headerEnd + 1];

          if (next.type === 'ImportDeclaration' || isRequire(next) || constants.has(next) || isTypeOnly(next) || next.directive !== undefined) {
            headerEnd++;
          } else {
            break;
          }
        }

        const declaredBy = new Map();

        body.forEach((statement, index) => {
          for (const name of declaredNames(statement)) {
            declaredBy.set(name, index);
          }
        });

        // What each constant below the header reads at load from the code
        // between the header and itself.
        const dependenciesOf = new Map();

        body.forEach((statement, index) => {
          if (index > headerEnd && constants.has(statement)) {
            const reads = constDeclarationOf(statement).declarations.flatMap((declarator) => [...namesReadAtLoad(sourceCode, declarator.init)]);

            dependenciesOf.set(statement, reads
              .map((name) => declaredBy.get(name))
              .filter((position) => position !== undefined && position > headerEnd && position < index));
          }
        });

        // Code that runs while the module loads (a loop, a call) can change
        // what a constant reads: one that reads anything of the file stays
        // below such code.
        const RUNS_AT_LOAD = new Set(['ExpressionStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement', 'IfStatement', 'SwitchStatement', 'TryStatement', 'BlockStatement', 'LabeledStatement', 'ThrowStatement']);
        const moduleNames = new Set([...declaredBy.keys(), ...body.flatMap((statement) => (statement.type === 'ImportDeclaration' ? statement.specifiers.map((specifier) => specifier.local.name) : []))]);

        // A constant that needs a function or class of the file while the
        // module loads belongs below it, and so does one that needs such a
        // constant.
        const pinned = new Set();

        for (const statement of dependenciesOf.keys()) {
          const index = body.indexOf(statement);

          const readsTheFile = constDeclarationOf(statement).declarations
            .some((declarator) => [...namesReadAtLoad(sourceCode, declarator.init)].some((name) => moduleNames.has(name)));

          if (readsTheFile && body.slice(headerEnd + 1, index).some((other) => RUNS_AT_LOAD.has(other.type) && other.directive === undefined)) {
            pinned.add(statement);
          }
        }

        let changed = true;

        while (changed) {
          changed = false;

          for (const [statement, dependencies] of dependenciesOf) {
            if (!pinned.has(statement) && dependencies.some((position) => !constants.has(body[position]) || pinned.has(body[position]))) {
              pinned.add(statement);
              changed = true;
            }
          }
        }

        body.forEach((statement) => {
          if (!dependenciesOf.has(statement) || pinned.has(statement)) {
            return;
          }

          const declaration = constDeclarationOf(statement);
          const dependencies = dependenciesOf.get(statement);

          const name = declaration.declarations.map((declarator) => declarator.id.name).join(', ');
          const anchor = body[headerEnd];

          context.report({
            node: statement,
            messageId: 'place',
            data: { name },

            // Another misplaced constant it reads moves first.
            fix: dependencies.length > 0
              ? null
              : (fixer) => {
                const firstLine = firstLineWithComments(sourceCode, statement);
                const start = sourceCode.getIndexFromLoc({ line: firstLine, column: 0 });
                const after = sourceCode.getCommentsAfter(statement).find((comment) => comment.loc.start.line === statement.loc.end.line);
                const end = (after ?? statement).range[1];
                const text = sourceCode.text.slice(start, end);
                const removeEnd = sourceCode.text[end] === '\n' ? end + 1 : end;

                // No imports: above the first statement (and its comment),
                // below a comment about the whole file.
                if (anchor === undefined) {
                  const firstStart = sourceCode.getIndexFromLoc({ line: firstLineWithComments(sourceCode, body[0]), column: 0 });

                  return [
                    fixer.insertTextBeforeRange([firstStart, firstStart], `${text}\n\n`),
                    fixer.removeRange([start, removeEnd]),
                  ];
                }

                const anchorComment = sourceCode.getCommentsAfter(anchor).find((comment) => comment.loc.start.line === anchor.loc.end.line);
                const anchorEnd = (anchorComment ?? anchor).range[1];

                return [
                  fixer.insertTextAfterRange([anchorEnd, anchorEnd], `\n\n${text}`),
                  fixer.removeRange([start, removeEnd]),
                ];
              },
          });
        });
      },
    };
  },
};
