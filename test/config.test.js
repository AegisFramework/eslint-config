import { describe, expect, test } from 'bun:test';

import stylistic from '@stylistic/eslint-plugin';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';

import houseStyle, { FORMATTING, plugin } from '../src/index.js';

const MESSY = `import { local } from './local.js';
import {readFileSync} from "node:fs"
export function load(path: string) {
\tif (!path) return null
\tconst text = readFileSync(path, 'utf8')
\t// Fill in the file's variables.
\treturn local(text)
}
const maximumSize = 10
export const SIZES = [
 1,2,
  3 ]
const MINIMUM_SIZE = 1
`;

const FORMATTED = `import { readFileSync } from 'node:fs';

import { local } from './local.js';

const MAXIMUM_SIZE = 10;

export const SIZES = [
  1,
  2,
  3,
];

const MINIMUM_SIZE = 1;

export const load = (path: string) => {
  if (!path) {
    return null;
  }

  const text = readFileSync(path, 'utf8');

  // Fill in the file's variables.
  return local(text);
};
`;

const createLinter = (fix) => new ESLint({
  overrideConfigFile: true,
  overrideConfig: [
    ...houseStyle,
    {
      files: ['**/*.ts'],
      languageOptions: { parser: tseslint.parser },
    },
  ],
  fix,
});

describe('the config', () => {
  test('turns on only rules that exist', () => {
    const missing = Object.keys(FORMATTING).filter((name) => {
      if (name.startsWith('house/')) {
        return plugin.rules[name.slice('house/'.length)] === undefined;
      }

      if (name.startsWith('@stylistic/')) {
        return stylistic.rules[name.slice('@stylistic/'.length)] === undefined;
      }

      return name !== 'curly';
    });

    expect(missing).toEqual([]);
  });

  test('turns on every house rule', () => {
    const house = Object.keys(plugin.rules).map((name) => `house/${name}`);

    expect(house.filter((name) => FORMATTING[name] === undefined)).toEqual([]);
  });

  test('accepts code in the house style', async () => {
    const [result] = await createLinter(false).lintText(FORMATTED, { filePath: 'example.ts' });

    expect(result.messages).toEqual([]);
  });

  test('rewrites code into the house style', async () => {
    const [result] = await createLinter(true).lintText(MESSY, { filePath: 'example.ts' });

    expect(result.messages).toEqual([]);
    expect(result.output).toBe(FORMATTED);
  });
});
