/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  overrides: [{ files: ['**/*.astro'], customSyntax: 'postcss-html' }],
  rules: {
    'color-no-invalid-hex': true,
    'declaration-property-value-no-unknown': true,
    'no-invalid-position-at-import-rule': true,
    'selector-max-id': 1,
  },
};
