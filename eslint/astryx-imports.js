// The one rule of where Astryx may be imported (decision D1026): `@astryxdesign/*` only in `organiseyou-ui`. This
// repository has no `src/astryx/`: nothing here imports Astryx, so a customer with their own markup never loads it
//
// Exported on its own so that a test can run exactly this rule (test/lint-astryx-rule.test.ts).

import { dangerSelectors } from './no-danger.js';

const message =
  'Astryx is imported only in organiseyou-ui (D1026). Use the shared control of @organiseyou/ui instead.';

/** @type {import('eslint').Linter.Config[]} */
export const astryxImportRules = [
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@astryxdesign/*', '@astryxdesign/**'], message }] },
      ],
      // `import()` and `require()` are not covered by the rule above
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression[source.value=/^@astryxdesign\\//]',
          message,
        },
        {
          selector: "CallExpression[callee.name='require'][arguments.0.value=/^@astryxdesign\\//]",
          message,
        },
        {
          selector: 'ExportAllDeclaration[source.value=/^@astryxdesign\\//]',
          message,
        },
        ...dangerSelectors,
      ],
    },
  },
];
