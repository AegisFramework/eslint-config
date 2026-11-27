/**
 * The house formatting as a flat-config entry, ready to spread into a
 * project's eslint.config.js:
 *
 *   import houseStyle from '@aegis-framework/eslint-config';
 *
 *   export default [
 *     ...houseStyle,
 *   ];
 *
 * It registers @stylistic as `@stylistic` and this package's rules as
 * `house`, and checks every JavaScript and TypeScript file. It doesn't choose
 * a parser: TypeScript files need one, such as typescript-eslint's.
 */

import stylistic from '@stylistic/eslint-plugin';

import { FORMATTING } from './formatting.js';
import plugin from './plugin.js';

const FILES = ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'];

const HOUSE_STYLE = {
  name: '@aegis-framework/eslint-config/formatting',
  files: FILES,
  plugins: {
    '@stylistic': stylistic,
    house: plugin,
  },
  rules: FORMATTING,
};

export { FORMATTING, plugin };

export default [HOUSE_STYLE];
