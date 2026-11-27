/**
 * The rules neither ESLint nor @stylistic has, as an ESLint plugin. Each
 * rule's file explains what it asks for and why; the config in index.js
 * registers this plugin as `house` and turns every rule on.
 */

import packageJson from '../package.json' with { type: 'json' };
import blankLineBeforeComments from './rules/blank-line-before-comments.js';
import blankLinesAroundBlocks from './rules/blank-lines-around-blocks.js';
import blankLinesAroundDocumentedMembers from './rules/blank-lines-around-documented-members.js';
import blankLinesAroundMultilineDeclarations from './rules/blank-lines-around-multiline-declarations.js';
import constantsAtTheTop from './rules/constants-at-the-top.js';
import controlBodiesOnOwnLines from './rules/control-bodies-on-own-lines.js';
import noSpaceBeforeSignatureParameters from './rules/no-space-before-signature-parameters.js';
import preferArrowFunctions from './rules/prefer-arrow-functions.js';
import sortedImports from './rules/sorted-imports.js';

export default {
  meta: {
    name: packageJson.name,
    version: packageJson.version,
  },
  rules: {
    'blank-line-before-comments': blankLineBeforeComments,
    'blank-lines-around-blocks': blankLinesAroundBlocks,
    'blank-lines-around-documented-members': blankLinesAroundDocumentedMembers,
    'blank-lines-around-multiline-declarations': blankLinesAroundMultilineDeclarations,
    'constants-at-the-top': constantsAtTheTop,
    'control-bodies-on-own-lines': controlBodiesOnOwnLines,
    'no-space-before-signature-parameters': noSpaceBeforeSignatureParameters,
    'prefer-arrow-functions': preferArrowFunctions,
    'sorted-imports': sortedImports,
  },
};
