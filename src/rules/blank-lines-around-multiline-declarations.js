import { checkBlankLinesAround, isBlock, statementListsOf } from '../set-apart.js';

/**
 * A declaration over several lines has a blank line before and after it,
 * like a block, unless it is the first or last statement of the block that
 * holds it: a `const` or `let` whose value is a condition over several lines,
 * an object literal or a call, a `type` alias, a class field. A declaration
 * on one line may sit with its neighbours. The comment written directly
 * above it belongs to it, so the blank line goes above the comment.
 *
 * A declaration that is also a block (`const load = () => { ... };`) is left
 * to blank-lines-around-blocks.
 */

const DECLARATIONS = new Set([
  'PropertyDefinition',
  'TSTypeAliasDeclaration',
  'VariableDeclaration',
]);

/** The declaration a statement makes, through `export` too. */
const declarationOf = (statement) => (statement.type.startsWith('Export') && statement.declaration ? statement.declaration : statement);

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Require a blank line before and after every declaration that spans several lines',
    },
    messages: {
      before: 'Leave a blank line above this multi-line declaration (above its comment, if it has one).',
      after: 'Leave a blank line after this multi-line declaration.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    const isMultilineDeclaration = (statement) => DECLARATIONS.has(declarationOf(statement).type)
      && statement.loc.start.line !== statement.loc.end.line
      && !isBlock(sourceCode, statement);

    const check = (node) => {
      for (const list of statementListsOf(node)) {
        checkBlankLinesAround(context, list, isMultilineDeclaration);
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
