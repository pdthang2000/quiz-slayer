// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    // ADR-015: the offline app never imports the API or the online app.
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/apps/api/**', '@quizslayer/api*'], message: 'apps/offline must not import apps/api.' },
            { group: ['**/apps/mobile/**', '@quizslayer/mobile*'], message: 'apps/offline must not import apps/mobile.' },
          ],
        },
      ],
    },
  },
]);
