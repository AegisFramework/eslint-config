/**
 * This package checks itself with its own formatting.
 */

import houseStyle from './src/index.js';

export default [
  {
    ignores: ['node_modules/**', '.claude/**'],
  },
  ...houseStyle,
];
