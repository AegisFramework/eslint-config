/**
 * No space between a method signature's name and its parameter list, in
 * interfaces and type literals (`render(): void;`): the one TypeScript
 * signature @stylistic's `space-before-function-paren` doesn't check
 * (it covers functions, methods, overloads and abstract methods).
 */

/**
 * The last token before a signature's parameter list (its name, the `?` of
 * an optional method, the `]` of a computed key or the `>` of its type
 * parameters) and the `(` that opens the list.
 */
const parameterListOpening = (sourceCode, { name, computed, optional, typeParameters }) => {
  if (name === null || name === undefined) {
    return null;
  }

  let last = typeParameters
    ? sourceCode.getLastToken(typeParameters)
    : sourceCode.getLastToken(name);

  if (!typeParameters && computed) {
    last = sourceCode.getTokenAfter(last);
  }

  if (!typeParameters && optional) {
    last = sourceCode.getTokenAfter(last);
  }

  const opening = sourceCode.getTokenAfter(last);

  return opening?.value === '(' ? [last, opening] : null;
};

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Disallow a space between an interface method\'s name and its parameters',
    },
    messages: {
      space: 'Remove the space before this parameter list.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    const check = (node, signature) => {
      const pair = parameterListOpening(sourceCode, signature);

      if (pair === null) {
        return;
      }

      const [before, opening] = pair;

      if (before.range[1] !== opening.range[0] && before.loc.end.line === opening.loc.start.line) {
        context.report({
          node,
          loc: opening.loc,
          messageId: 'space',
          fix: (fixer) => fixer.removeRange([before.range[1], opening.range[0]]),
        });
      }
    };

    return {
      TSMethodSignature: (node) => check(node, { name: node.key, computed: node.computed, optional: node.optional, typeParameters: node.typeParameters }),
    };
  },
};
