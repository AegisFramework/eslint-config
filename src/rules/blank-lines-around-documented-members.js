import { firstLineWithComments, insertBlankLineAbove, isBlankLine, startsItsLine } from '../source-lines.js';

/**
 * A member with a doc comment (`/** ... *\/`) has a blank line before its
 * comment and after the member, unless it is the first or last member. This
 * applies in classes, interfaces, object literals, enums, type literals and
 * constructor parameter lists, so each documented member reads as its own
 * paragraph.
 */

const hasDocComment = (sourceCode, member) => {
  const comments = sourceCode.getCommentsBefore(member);
  const last = comments[comments.length - 1];

  return last !== undefined
    && last.type === 'Block'
    && last.value.startsWith('*')
    && last.loc.end.line === member.loc.start.line - 1
    && startsItsLine(sourceCode, last);
};

const constructorParameters = (node) => {
  const parent = node.parent;

  if (parent?.type === 'MethodDefinition' && parent.kind === 'constructor') {
    return node.params;
  }

  return [];
};

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      description: 'Require a blank line around every member that has a doc comment',
    },
    messages: {
      before: 'Leave a blank line above this documented member\'s comment.',
      after: 'Leave a blank line after this documented member.',
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.sourceCode;

    const checkMembers = (members) => {
      for (let index = 0; index < members.length; index++) {
        const member = members[index];

        if (!hasDocComment(sourceCode, member)) {
          continue;
        }

        const previous = members[index - 1];
        const next = members[index + 1];

        if (previous !== undefined && previous.loc.end.line < member.loc.start.line) {
          const firstLine = firstLineWithComments(sourceCode, member);

          if (!isBlankLine(sourceCode, firstLine - 1)) {
            context.report({
              node: member,
              messageId: 'before',
              fix: insertBlankLineAbove(sourceCode, firstLine),
            });
          }
        }

        if (next !== undefined && next.loc.start.line > member.loc.end.line) {
          const lineAfter = member.loc.end.line + 1;

          if (!isBlankLine(sourceCode, lineAfter)) {
            context.report({
              node: member,
              loc: { start: member.loc.end, end: member.loc.end },
              messageId: 'after',
              fix: insertBlankLineAbove(sourceCode, lineAfter),
            });
          }
        }
      }
    };

    return {
      ClassBody: (node) => checkMembers(node.body),
      TSInterfaceBody: (node) => checkMembers(node.body),
      TSTypeLiteral: (node) => checkMembers(node.members),
      TSEnumBody: (node) => checkMembers(node.members),
      ObjectExpression: (node) => checkMembers(node.properties),
      FunctionExpression: (node) => checkMembers(constructorParameters(node)),
    };
  },
};
