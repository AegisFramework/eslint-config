import rule from '../src/rules/sorted-imports.js';
import { ruleTester } from './rule-tester.js';

ruleTester.run('sorted-imports', rule, {
  valid: [
    "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\n\nimport stylistic from '@stylistic/eslint-plugin';\nimport eslint from 'eslint';\n\nimport { far } from '../../far.js';\nimport { helper } from '../helper.js';\nimport { local } from './local.js';",

    // An import that only runs a module splits the imports into runs sorted on their own.
    "import { second } from 'second';\nimport './setup.js';\nimport { first } from 'first';",

    // A comment above an import has a blank line above it, inside a group too.
    "import { first } from 'first';\n\n// Needed by the third.\nimport { second } from 'second';\nimport { third } from 'third';",
    {
      code: "import { join } from 'node:path';\n\nimport { format } from '@/lib/dates';\nimport { local } from './local.js';",
      options: [{ projectPrefixes: ['@/'] }],
    },
  ],
  invalid: [
    {
      code: "import { local } from './local.js';\nimport { join } from 'node:path';\nimport eslint from 'eslint';",
      output: "import { join } from 'node:path';\n\nimport eslint from 'eslint';\n\nimport { local } from './local.js';",
      errors: [{ messageId: 'order' }],
    },
    {
      code: "import { second, first } from 'module';",
      output: "import { first, second } from 'module';",
      errors: [{ messageId: 'names' }],
    },
    {
      // The project's files: the farthest first.
      code: "import { near } from './near.js';\nimport { far } from '../../far.js';\nimport { middle } from '../middle.js';",
      output: "import { far } from '../../far.js';\nimport { middle } from '../middle.js';\nimport { near } from './near.js';",
      errors: [{ messageId: 'order' }],
    },
    {
      // A comment right above an import moves with it.
      code: "import { second } from 'second';\n// Needed by the first.\nimport { first } from 'first';",
      output: "// Needed by the first.\nimport { first } from 'first';\nimport { second } from 'second';",
      errors: [{ messageId: 'order' }],
    },
    {
      // Inside its group, the comment keeps a blank line above it.
      code: "import { first } from 'first';\nimport { third } from 'third';\n// Needed by the third.\nimport { second } from 'second';",
      output: "import { first } from 'first';\n\n// Needed by the third.\nimport { second } from 'second';\nimport { third } from 'third';",
      errors: [{ messageId: 'order' }],
    },
    {
      // Without `projectPrefixes`, an alias reads as a package.
      code: "import { local } from './local.js';\nimport { format } from '@/lib/dates';",
      output: "import { format } from '@/lib/dates';\n\nimport { local } from './local.js';",
      errors: [{ messageId: 'order' }],
    },
    {
      // With it, the alias is one of the project's files, from its root.
      code: "import { local } from './local.js';\n\nimport { format } from '@/lib/dates';",
      output: "import { format } from '@/lib/dates';\nimport { local } from './local.js';",
      options: [{ projectPrefixes: ['@/'] }],
      errors: [{ messageId: 'order' }],
    },
  ],
});
