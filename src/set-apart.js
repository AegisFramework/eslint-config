import { firstLineWithComments, insertBlankLineAbove, isBlankLine } from './source-lines.js';

/**
 * What the rules that set statements apart share: which statements are
 * blocks, the statement lists they check, and the check itself. A statement
 * that is set apart has a blank line above it (above the comments and
 * decorators that belong to it) and below it, unless it is the first or last
 * of its list.
 */

const CONTROL_STATEMENTS = new Set([
  'DoWhileStatement',
  'ForInStatement',
  'ForOfStatement',
  'ForStatement',
  'IfStatement',
  'LabeledStatement',
  'SwitchStatement',
  'TryStatement',
  'WhileStatement',
]);

/**
 * The nodes whose closing brace closes a block. Object literals, object
 * types and destructuring patterns also end in a brace, but are not blocks.
 */
const BLOCK_BODIES = new Set([
  'BlockStatement',
  'ClassBody',
  'StaticBlock',
  'SwitchStatement',
  'TSEnumBody',
  'TSEnumDeclaration',
  'TSInterfaceBody',
  'TSModuleBlock',
]);

/**
 * Whether a statement is a block: an `if`, loop, `switch` or `try`, or a
 * statement over several lines whose last line starts with the brace that
 * closes a block (a function, a class, a call with a trailing callback).
 */
export const isBlock = (sourceCode, node) => {
  if (CONTROL_STATEMENTS.has(node.type)) {
    return true;
  }

  if (node.loc.start.line === node.loc.end.line) {
    return false;
  }

  // Walk back from the statement's last token to the first one on its line.
  const lastLine = node.loc.end.line;
  let firstToken = sourceCode.getLastToken(node);

  while (true) {
    const before = sourceCode.getTokenBefore(firstToken);

    if (before === null || before.loc.end.line !== lastLine || before.range[0] < node.range[0]) {
      break;
    }

    firstToken = before;
  }

  if (firstToken.loc.start.line !== lastLine || firstToken.type !== 'Punctuator' || firstToken.value !== '}') {
    return false;
  }

  const owner = sourceCode.getNodeByRangeIndex(firstToken.range[0]);

  return owner !== null && BLOCK_BODIES.has(owner.type);
};

/** The statement lists (and class bodies) whose entries are checked. */
export const statementListsOf = (node) => {
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
    case 'StaticBlock':
    case 'TSModuleBlock':
    case 'ClassBody':
      return [node.body];

    case 'SwitchCase':
      return [node.consequent];

    default:
      return [];
  }
};

/**
 * Reports each statement of a list that `isSetApart` picks and that has no
 * blank line above or below it, as the rule's `before` and `after` messages.
 */
export const checkBlankLinesAround = (context, statements, isSetApart) => {
  const sourceCode = context.sourceCode;

  for (let index = 0; index < statements.length; index++) {
    const statement = statements[index];

    if (!isSetApart(statement)) {
      continue;
    }

    const previous = statements[index - 1];
    const next = statements[index + 1];

    if (previous !== undefined) {
      const firstLine = firstLineWithComments(sourceCode, statement);

      if (firstLine > previous.loc.end.line && !isBlankLine(sourceCode, firstLine - 1)) {
        context.report({
          node: statement,
          messageId: 'before',
          fix: insertBlankLineAbove(sourceCode, firstLine),
        });
      }
    }

    if (next !== undefined) {
      const lineAfter = statement.loc.end.line + 1;

      if (next.loc.start.line > statement.loc.end.line && !isBlankLine(sourceCode, lineAfter)) {
        context.report({
          node: statement,
          loc: { start: statement.loc.end, end: statement.loc.end },
          messageId: 'after',
          fix: insertBlankLineAbove(sourceCode, lineAfter),
        });
      }
    }
  }
};
