/**
 * ESLint's RuleTester, wired to bun:test and the TypeScript parser, so each
 * rule's tests can use TypeScript and plain JavaScript alike.
 */

import { describe, it } from 'bun:test';

import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

export const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
  },
});
