import { insertBlankLineAbove, startsItsLine } from '../source-lines.js';

/**
 * A comment on a line of its own has a blank line above it, so it starts a
 * new paragraph: it introduces the statement, property, element, argument or
 * member below it, and the blank line sets that apart from what comes before.
 *
 * Not when the comment is the first thing in its block or list (right below
 * the `{`, `[` or `(`), when it goes on from the comment on the line above,
 * or when it sits inside an expression: above the `.then()` of a chain, the
 * `&&` of a condition or the `|` of a union, which go on from the line above.
 * A comment after the last item of a list, before its closing bracket, also
 * gets a blank line.
 */

const CLOSING_BRACKETS = new Set([
  '}',
  ']',
  ')',
]);

/**
 * Where a node starts, counting its decorators. TypeScript lets a class's
 * decorators come before `export`, outside the export statement's range.
 */
const decoratedStart = (node) => {
  const decorators = node.decorators?.length ? node.decorators : (node.declaration?.decorators ?? []);
  const first = decorators[0];

  return first !== undefined && first.range[0] < node.range[0] ? first : node;
};

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Require a blank line above a comment that introduces a statement, property, element or member, unless it is the first in its block or list',
    },
    messages: {
      before: 'Leave a blank line above this comment.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;
    const checked = new Set();

    /**
     * Whether a comment fills its line and the line above holds code (or a
     * comment that follows code), so the comment needs a blank line above.
     */
    const needsBlankLine = (comment) => {
      if (!startsItsLine(sourceCode, comment)) {
        return false;
      }

      const after = sourceCode.getTokenAfter(comment, { includeComments: true });

      if (after !== null && after.loc.start.line === comment.loc.end.line) {
        return false;
      }

      const before = sourceCode.getTokenBefore(comment, { includeComments: true });

      if (before === null || before.loc.end.line !== comment.loc.start.line - 1) {
        return false;
      }

      // The comment goes on from the one above.
      const continues = before.type === 'Line' || before.type === 'Block';

      return !(continues && startsItsLine(sourceCode, before));
    };

    const check = (comments) => {
      for (const comment of comments) {
        if (checked.has(comment)) {
          continue;
        }

        checked.add(comment);

        if (needsBlankLine(comment)) {
          context.report({
            loc: comment.loc,
            messageId: 'before',
            fix: insertBlankLineAbove(sourceCode, comment.loc.start.line),
          });
        }
      }
    };

    /** The comments after a list's last item, before the bracket that closes it. */
    const trailingComments = (last) => {
      let next = sourceCode.getTokenAfter(last);

      if (next !== null && next.value === ',') {
        next = sourceCode.getTokenAfter(next);
      }

      if (next === null) {
        return sourceCode.getCommentsAfter(sourceCode.ast.tokens.at(-1) ?? last);
      }

      return CLOSING_BRACKETS.has(next.value) ? sourceCode.getCommentsBefore(next) : [];
    };

    const checkLists = (node) => {
      for (const key of sourceCode.visitorKeys[node.type] ?? []) {
        const list = node[key];

        if (!Array.isArray(list)) {
          continue;
        }

        const items = list.filter((item) => item !== null);

        // The first item's comments sit right below the bracket.
        for (const item of items.slice(1)) {
          check(sourceCode.getCommentsBefore(decoratedStart(item)));
        }

        if (items.length > 0) {
          check(trailingComments(items[items.length - 1]));
        }
      }
    };

    return {
      '*': checkLists,
    };
  },
};
