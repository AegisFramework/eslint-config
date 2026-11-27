/**
 * The body of an `if`, `else`, loop or `try` is a full block on its own
 * lines: `if (condition) { return; }` becomes
 *
 *   if (condition) {
 *     return;
 *   }
 *
 * Functions may still keep a one-line body (`(item) => { total += item; }`).
 */

const controlBodies = (node) => {
  switch (node.type) {
    case 'IfStatement':
      return [node.consequent, node.alternate];

    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
      return [node.body];

    case 'TryStatement':
      return [node.block, node.handler?.body, node.finalizer];

    default:
      return [];
  }
};

const indentationOf = (sourceCode, line) => /^\s*/.exec(sourceCode.lines[line - 1])[0];

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Put the body of every if, else, loop and try on its own lines',
    },
    messages: {
      ownLines: 'Put this block\'s body on its own lines, below the opening brace.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    const check = (node) => {
      for (const block of controlBodies(node)) {
        if (block?.type !== 'BlockStatement' || block.body.length === 0) {
          continue;
        }

        const openingBrace = sourceCode.getFirstToken(block);
        const closingBrace = sourceCode.getLastToken(block);
        const breaks = [];
        let previous = openingBrace;

        for (const statement of block.body) {
          const first = sourceCode.getFirstToken(statement, { includeComments: true });

          if (first.loc.start.line === previous.loc.end.line) {
            breaks.push([previous, first]);
          }

          previous = sourceCode.getLastToken(statement);
        }

        const beforeClosing = sourceCode.getTokenBefore(closingBrace, { includeComments: true });

        if (beforeClosing.loc.end.line === closingBrace.loc.start.line) {
          breaks.push([beforeClosing, closingBrace]);
        }

        if (breaks.length === 0) {
          continue;
        }

        const outer = indentationOf(sourceCode, openingBrace.loc.start.line);
        const inner = `${outer}  `;

        context.report({
          node: block,
          messageId: 'ownLines',
          fix: (fixer) => breaks.map(([before, after]) => fixer.replaceTextRange(
            [before.range[1], after.range[0]],
            `\n${after === closingBrace ? outer : inner}`,
          )),
        });
      }
    };

    return {
      IfStatement: check,
      ForStatement: check,
      ForInStatement: check,
      ForOfStatement: check,
      WhileStatement: check,
      DoWhileStatement: check,
      TryStatement: check,
    };
  },
};
