import js from '@eslint/js';
import globals from 'globals';
import prettierConfig from 'eslint-config-prettier';

export default [
  // Terapkan rules ESLint standar untuk JavaScript
  js.configs.recommended,

  {
    languageOptions: {
      // Beritahu ESLint: kita di lingkungan Node.js (ada process, __dirname, dll)
      globals: {
        ...globals.node,
      },
      ecmaVersion: 2022,
      sourceType: 'module',
    },

    rules: {
      // Error — hal-hal yang langsung jadi bug
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-console': 'off',

      // Warning — code smell, tidak langsung bug
      'prefer-const': 'warn',
      'no-var': 'warn',
      'eqeqeq': ['warn', 'always'],
    },
  },

  // Matikan rule ESLint yang konflik dengan Prettier (harus paling terakhir)
  prettierConfig,

  // Abaikan folder yang tidak perlu di-lint
  {
    ignores: ['node_modules/**', 'dist/**', 'coverage/**'],
  },
];
