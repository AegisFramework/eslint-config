import { checkBlankLinesAround, isBlock, statementListsOf } from '../set-apart.js';

/**
 * A block has a blank line before and after it, unless it is the first or
 * last statement of the block that holds it. The comment written directly
 * above a block belongs to it, so the blank line goes above the comment.
 *
 * Blocks are `if`s, loops, `switch`es and `try`s, and any statement over
 * several lines whose last line starts with the brace that closes a block:
 * a function, a class, an interface, an enum, or a call with a trailing
 * callback (`items.forEach((item) => { ... });`). An object literal, or a
 * call that spans several lines but ends in `)`, is not a block. Class
 * members follow the same rule, so methods are set apart from each other.
 */

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Require a blank line before and after every block (if, loop, switch, try, function, class, call with a trailing callback)',
    },
    messages: {
      before: 'Leave a blank line above this block (above its comment, if it has one).',
      after: 'Leave a blank line after this block.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    const check = (node) => {
      for (const list of statementListsOf(node)) {
        checkBlankLinesAround(context, list, (statement) => isBlock(sourceCode, statement));
      }
    };

    return {
      Program: check,
      BlockStatement: check,
      StaticBlock: check,
      TSModuleBlock: check,
      ClassBody: check,
      SwitchCase: check,
    };
  },
};
