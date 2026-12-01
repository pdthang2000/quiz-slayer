// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    // The app never imports the API's code (CLAUDE.md); shared types come from packages/.
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/apps/api/**', '@quizslayer/api*'], message: 'apps/mobile must not import apps/api.' }] },
      ],
    },
  },
  {
    // iOS gotcha: the native Stack header is see-through, so a scroll view's first rows are drawn
    // behind it (title too high, buttons that cannot be tapped). Every scroll view must say how it
    // handles the header: "automatic" (the normal case) or "never" (with a comment why).
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "JSXOpeningElement[name.name=/^(ScrollView|FlatList|SectionList)$/]:not(:has(JSXAttribute[name.name='contentInsetAdjustmentBehavior']))",
          message:
            'Add contentInsetAdjustmentBehavior="automatic" so the content starts below the iOS header (CLAUDE.md, Layout gotchas).',
        },
      ],
    },
  },
]);
