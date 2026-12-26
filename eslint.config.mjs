import js from '@eslint/js';
import * as astroParser from 'astro-eslint-parser';
import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.astro/', '.local/', 'prototypes/', 'node_modules/']),
  js.configs.recommended,
  {
    rules: {
      eqeqeq: 'error',
      'no-eval': 'error',
      'no-implicit-coercion': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    ignores: ['**/*.astro/*'],
    extends: [ts.configs.strictTypeChecked],
    languageOptions: { parserOptions: { project: './tsconfig.eslint.json' } },
  },
  {
    files: ['*.mjs', 'tests/**/*.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/scripts/**/*.{js,ts}'],
    languageOptions: { globals: globals.browser },
  },
  astro.configs.recommended,
  {
    files: ['**/*.astro'],
    extends: [ts.configs.strictTypeChecked],
    languageOptions: {
      parser: astroParser,
      parserOptions: { parser: ts.parser, project: './tsconfig.eslint.json', extraFileExtensions: ['.astro'] },
    },
    rules: {
      'astro/no-set-html-directive': 'error',
      'astro/no-unsafe-inline-scripts': 'error',
      'astro/valid-compile': 'error',
    },
  },
);
