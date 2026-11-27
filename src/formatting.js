/**
 * The house formatting, as ESLint rule settings. @stylistic carries the
 * formatting rules ESLint deprecated, TypeScript-aware; the rules neither
 * has are this package's own plugin, registered as `house`. `eslint --fix`
 * applies all of them except moving a function above the code that uses it.
 */
export const FORMATTING = {
  // Indentation: 2 spaces. Markup inside template literals follows the HTML
  // it builds, so it isn't checked.
  '@stylistic/indent': ['error', 2, {
    SwitchCase: 1,
    ignoredNodes: ['TemplateLiteral *'],
  }],

  // Spacing
  '@stylistic/arrow-spacing': 'error',
  '@stylistic/comma-spacing': 'error',
  '@stylistic/function-call-spacing': ['error', 'never'],
  '@stylistic/key-spacing': 'error',
  '@stylistic/keyword-spacing': 'error',

  // `{ a }`, but `[a]`, `(a)` and `<T>`; one item per line once a list spans lines
  '@stylistic/list-style': 'error',
  '@stylistic/no-multiple-empty-lines': ['error', { max: 1, maxBOF: 0, maxEOF: 0 }],
  '@stylistic/no-tabs': 'error',
  '@stylistic/no-trailing-spaces': 'error',
  '@stylistic/space-before-blocks': 'error',
  '@stylistic/space-before-function-paren': ['error', { named: 'never', anonymous: 'never', asyncArrow: 'always' }],
  '@stylistic/space-infix-ops': 'error',
  'house/no-space-before-signature-parameters': 'error',
  '@stylistic/block-spacing': 'error',
  '@stylistic/computed-property-spacing': 'error',
  '@stylistic/generator-star-spacing': ['error', { before: false, after: true }],
  '@stylistic/no-mixed-spaces-and-tabs': 'error',
  '@stylistic/no-multi-spaces': 'error',
  '@stylistic/no-whitespace-before-property': 'error',
  '@stylistic/rest-spread-spacing': 'error',
  '@stylistic/semi-spacing': 'error',
  '@stylistic/space-unary-ops': 'error',
  '@stylistic/spaced-comment': ['error', 'always', { markers: ['/'], block: { balanced: true } }],
  '@stylistic/switch-colon-spacing': 'error',
  '@stylistic/template-curly-spacing': 'error',
  '@stylistic/template-tag-spacing': 'error',
  '@stylistic/type-annotation-spacing': 'error',
  '@stylistic/type-generic-spacing': 'error',
  '@stylistic/type-named-tuple-spacing': 'error',
  '@stylistic/yield-star-spacing': 'error',

  // Punctuation
  '@stylistic/arrow-parens': ['error', 'always'],
  '@stylistic/comma-dangle': ['error', 'always-multiline'],
  '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
  '@stylistic/comma-style': 'error',
  '@stylistic/member-delimiter-style': 'error',
  '@stylistic/new-parens': 'error',
  '@stylistic/no-extra-semi': 'error',
  '@stylistic/semi': ['error', 'always'],
  '@stylistic/semi-style': 'error',
  '@stylistic/wrap-iife': ['error', 'inside'],

  // Line breaks: a continued expression starts its line with the operator
  // (`+ 'more text'`, `&& ready`) and a chain with its dot.
  '@stylistic/dot-location': ['error', 'property'],
  '@stylistic/operator-linebreak': ['error', 'before'],

  // Blocks and blank lines
  '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }],
  curly: ['error', 'all'],
  '@stylistic/eol-last': 'error',
  '@stylistic/padded-blocks': ['error', 'never'],
  'house/blank-line-before-comments': 'error',
  'house/blank-lines-around-blocks': 'error',
  'house/blank-lines-around-documented-members': 'error',
  'house/blank-lines-around-multiline-declarations': 'error',
  'house/control-bodies-on-own-lines': 'error',

  // Constants, functions and imports
  'house/constants-at-the-top': 'error',
  'house/prefer-arrow-functions': 'error',
  'house/sorted-imports': 'error',
};
