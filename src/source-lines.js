/**
 * Line helpers shared by the rules. ESLint reports and fixes by
 * character offset, but the house rules are about lines (is the line above a
 * block blank?), so these translate between the two.
 */

/**
 * Whether a line (1-based) holds nothing but whitespace.
 */
export const isBlankLine = (sourceCode, line) => {
  const text = sourceCode.lines[line - 1];

  return text !== undefined && text.trim() === '';
};

/**
 * Where a node starts, counting its decorators. TypeScript lets a class's
 * decorators come before `export` (`@Component('main-menu')` above
 * `export class MainMenu`), outside the export statement's own range.
 */
const decoratedStart = (node) => {
  const decorators = node.decorators?.length ? node.decorators : (node.declaration?.decorators ?? []);
  const first = decorators[0];

  return first !== undefined && first.range[0] < node.range[0] ? first : node;
};

/**
 * The first line of a node (with its decorators) together with the comments
 * written directly above it: a comment on its own line, with no blank line
 * between it and the node (or the comment below it), belongs to the node.
 */
export const firstLineWithComments = (sourceCode, node) => {
  const start = decoratedStart(node);
  let firstLine = start.loc.start.line;
  const comments = sourceCode.getCommentsBefore(start);

  for (let index = comments.length - 1; index >= 0; index--) {
    const comment = comments[index];

    if (comment.loc.end.line !== firstLine - 1 || !startsItsLine(sourceCode, comment)) {
      break;
    }

    firstLine = comment.loc.start.line;
  }

  return firstLine;
};

/**
 * Whether nothing but whitespace comes before a token or comment on its line.
 */
export const startsItsLine = (sourceCode, tokenOrComment) => {
  const line = sourceCode.lines[tokenOrComment.loc.start.line - 1];

  return line.slice(0, tokenOrComment.loc.start.column).trim() === '';
};

/**
 * A fix that inserts an empty line right above a line.
 */
export const insertBlankLineAbove = (sourceCode, line) => (fixer) => {
  const offset = sourceCode.getIndexFromLoc({ line, column: 0 });

  return fixer.insertTextBeforeRange([offset, offset], '\n');
};
