export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Tailwind's Vite plugin resolves package imports using string notation.
    'import-notation': 'string',
    'at-rule-no-unknown': [
      true,
      { ignoreAtRules: ['theme', 'source', 'custom-variant', 'apply', 'utility', 'variant'] },
    ],
    // The global sheet groups components by feature. Different components style the same descendant tags.
    'no-descending-specificity': null,
    'selector-class-pattern': '^[a-zA-Z][a-zA-Z0-9-]*$',
  },
}
