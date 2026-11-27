/**
 * Functions are arrow functions: `export const interpolate = (from, to) => { ... };`.
 * `function` stays only where an arrow can't do the job: generators,
 * overloads, assertion functions (`asserts value is ...`), and functions that
 * use their own `this`, `arguments`, `super` or `new.target`, or that are
 * called with `new`. Methods (in classes and object literals) stay methods.
 *
 * The fix rewrites a function only when that is safe. A declaration is
 * rewritten when nothing refers to it above it, since a `const` can't be used
 * before its line runs; otherwise the report asks for the function to be
 * moved above the code that calls it first. An expression is rewritten where
 * an arrow needs no extra parentheses.
 */

const STATEMENT_LISTS = new Set(['Program', 'BlockStatement', 'StaticBlock', 'SwitchCase', 'TSModuleBlock']);

/**
 * The parents in which a function expression can become an arrow function
 * without parentheses (an arrow binds looser than `||`, `.call()` or `as`).
 */
const ARROW_FRIENDLY_PARENTS = new Set([
  'ArrayExpression',
  'ArrowFunctionExpression',
  'AssignmentExpression',
  'AssignmentPattern',
  'AwaitExpression',
  'CallExpression',
  'ConditionalExpression',
  'NewExpression',
  'Property',
  'PropertyDefinition',
  'ReturnStatement',
  'SpreadElement',
  'VariableDeclarator',
  'YieldExpression',
]);

const isMethod = (node) => {
  const parent = node.parent;

  return parent.type === 'MethodDefinition'
    || parent.type === 'TSAbstractMethodDefinition'
    || (parent.type === 'Property' && (parent.method || parent.kind !== 'init'));
};

/**
 * Whether the function uses its own `this`, `arguments`, `super` or
 * `new.target`, looking through nested arrow functions (which share them)
 * but not into nested functions or classes (which have their own).
 */
const usesOwnContext = (sourceCode, functionNode) => {
  const firstParameter = functionNode.params[0];

  if (firstParameter?.type === 'Identifier' && firstParameter.name === 'this') {
    return true;
  }

  // `arguments` is a variable of the function's own scope, which nested
  // arrow functions refer to as well.
  const argumentsVariable = sourceCode.getScope(functionNode).set.get('arguments');

  if (argumentsVariable !== undefined && argumentsVariable.references.length > 0) {
    return true;
  }

  const visit = (node) => {
    switch (node.type) {
      case 'ThisExpression':
      case 'Super':
        return true;

      case 'MetaProperty':
        return node.meta.name === 'new';

      // A nested function or class has a `this` of its own.
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ClassBody':
        return false;

      default:
        break;
    }

    for (const key of sourceCode.visitorKeys[node.type] ?? []) {
      const value = node[key];
      const children = Array.isArray(value) ? value : [value];

      for (const child of children) {
        if (child !== null && typeof child === 'object' && typeof child.type === 'string' && visit(child)) {
          return true;
        }
      }
    }

    return false;
  };

  return visit(functionNode.body);
};

const isAssertionFunction = (node) => {
  const predicate = node.returnType?.typeAnnotation;

  return predicate?.type === 'TSTypePredicate' && predicate.asserts === true;
};

const isOverloadImplementation = (node) => {
  const statement = node.parent.type === 'ExportNamedDeclaration' ? node.parent : node;
  const siblings = statement.parent.body ?? statement.parent.consequent ?? [];

  return siblings.some((sibling) => {
    const declaration = sibling.type === 'ExportNamedDeclaration' ? sibling.declaration : sibling;

    return declaration?.type === 'TSDeclareFunction' && declaration.id?.name === node.id.name;
  });
};

/**
 * A function stored in a capitalized property (`globalThis.Image = function () { ... }`)
 * stands in for a class: something calls it with `new`, which an arrow
 * function can't take.
 */
const isAssignedAsConstructor = (node) => {
  const parent = node.parent;

  return parent.type === 'AssignmentExpression'
    && parent.right === node
    && parent.left.type === 'MemberExpression'
    && !parent.left.computed
    && /^[A-Z]/.test(parent.left.property.name ?? '');
};

const isConstructed = (variable) => variable.references.some((reference) => {
  const parent = reference.identifier.parent;

  return (parent.type === 'NewExpression' && parent.callee === reference.identifier)
    || (parent.type === 'MemberExpression' && parent.object === reference.identifier && parent.property.name === 'prototype');
});

const hasCommentsBetween = (sourceCode, start, end) => sourceCode.getAllComments()
  .some((comment) => comment.range[0] >= start && comment.range[1] <= end);

/**
 * In a .tsx or .jsx file, `<T>(…) =>` reads as the start of a JSX element, so
 * a lone type parameter with no constraint or default gets a trailing comma:
 * `<T,>(…) =>`.
 */
const typeParametersText = (sourceCode, typeParameters, inJsx) => {
  const text = sourceCode.getText(typeParameters);
  const [only, ...others] = typeParameters.params;
  const ambiguous = inJsx && others.length === 0 && !only.constraint && !only.default;

  return ambiguous ? `${text.slice(0, -1)},>` : text;
};

/**
 * `<T>(parameters): ReturnType => `, read from the function's own source:
 * everything from its type parameters up to its body.
 */
const arrowSignature = (sourceCode, node, inJsx) => {
  let token = sourceCode.getFirstToken(node);

  if (node.async) {
    token = sourceCode.getTokenAfter(token);
  }

  // `token` is now the `function` keyword; a generator would have a `*`.
  const afterName = node.typeParameters ?? node.id ?? token;
  const openParenthesis = sourceCode.getTokenAfter(afterName);

  if (openParenthesis.value !== '(') {
    return null;
  }

  const typeParameters = node.typeParameters === undefined || node.typeParameters === null
    ? ''
    : typeParametersText(sourceCode, node.typeParameters, inJsx);

  const parametersAndReturnType = sourceCode.text.slice(openParenthesis.range[0], node.body.range[0]).trimEnd();

  return `${node.async ? 'async ' : ''}${typeParameters}${parametersAndReturnType} => `;
};

export default {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Write functions as arrow functions unless they need to be a `function`',
    },
    messages: {
      declaration: 'Write `{{name}}` as an arrow function: `const {{name}} = (...) => { ... };`.',
      declarationUsedAbove: 'Write `{{name}}` as an arrow function, and move it above line {{line}}, which uses it: a `const` can\'t be used before its line runs.',
      defaultExport: 'Write this as an arrow function in a `const`, then `export default` that name.',
      expression: 'Write this function as an arrow function.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;
    const inJsx = /\.[jt]sx$/.test(context.filename);

    const needsFunction = (node) => node.generator
      || isAssertionFunction(node)
      || usesOwnContext(sourceCode, node);

    return {
      FunctionDeclaration(node) {
        if (needsFunction(node) || node.id === null || node.declare) {
          if (node.id === null && !needsFunction(node)) {
            context.report({ node, messageId: 'defaultExport' });
          }

          return;
        }

        if (isOverloadImplementation(node)) {
          return;
        }

        const name = node.id.name;
        const [variable] = sourceCode.getDeclaredVariables(node);

        if (variable === undefined || isConstructed(variable)) {
          return;
        }

        if (node.parent.type === 'ExportDefaultDeclaration') {
          context.report({ node: node.id, messageId: 'defaultExport' });

          return;
        }

        const valueReferences = variable.references.filter((reference) => reference.isValueReference !== false);
        const usedAbove = valueReferences.find((reference) => reference.identifier.range[0] < node.range[0]);

        if (usedAbove !== undefined) {
          context.report({
            node: node.id,
            messageId: 'declarationUsedAbove',
            data: { name, line: String(usedAbove.identifier.loc.start.line) },
          });

          return;
        }

        const statement = node.parent.type === 'ExportNamedDeclaration' ? node.parent : node;
        const signature = arrowSignature(sourceCode, node, inJsx);

        const fixable = signature !== null
          && STATEMENT_LISTS.has(statement.parent.type)
          && !valueReferences.some((reference) => reference.isWrite())
          && !hasCommentsBetween(sourceCode, node.range[0], node.body.range[0]);

        context.report({
          node: node.id,
          messageId: 'declaration',
          data: { name },
          fix: fixable
            ? (fixer) => fixer.replaceText(node, `const ${name} = ${signature}${sourceCode.getText(node.body)};`)
            : null,
        });
      },

      FunctionExpression(node) {
        if (isMethod(node) || needsFunction(node) || isAssignedAsConstructor(node)) {
          return;
        }

        const [ownName] = sourceCode.getDeclaredVariables(node).filter((variable) => variable.name === node.id?.name);

        if (ownName !== undefined && isConstructed(ownName)) {
          return;
        }

        const before = sourceCode.getTokenBefore(node);
        const after = sourceCode.getTokenAfter(node);

        const parenthesized = before?.value === '(' && after?.value === ')'
          && !(node.parent.type === 'CallExpression' && node.parent.arguments.includes(node));

        const parent = node.parent;

        const safePosition = parenthesized
          || (ARROW_FRIENDLY_PARENTS.has(parent.type)
            && !(parent.type === 'NewExpression' && parent.callee === node)
            && !(parent.type === 'CallExpression' && parent.callee === node));

        const signature = arrowSignature(sourceCode, node, inJsx);

        const fixable = signature !== null
          && safePosition
          && (ownName === undefined || ownName.references.length === 0)
          && !(parent.type === 'NewExpression' && parent.callee === node)
          && !hasCommentsBetween(sourceCode, node.range[0], node.body.range[0]);

        context.report({
          node,
          loc: sourceCode.getFirstToken(node).loc,
          messageId: 'expression',
          fix: fixable
            ? (fixer) => fixer.replaceText(node, `${signature}${sourceCode.getText(node.body)}`)
            : null,
        });
      },
    };
  },
};
