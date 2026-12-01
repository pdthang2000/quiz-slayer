// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import { builtinModules } from 'node:module';
import tseslint from 'typescript-eslint';

// Prisma stays in infrastructure/; contexts do not reach into each other's domain.
const CONTEXTS = ['card-library', 'daily-practice', 'question-bank'];

const outsideInfrastructure = [
  {
    group: ['@prisma/*'],
    message:
      'Prisma types stay in infrastructure/. Map rows to domain objects there.',
  },
  {
    group: ['**/prisma/prisma.service'],
    message: 'Only repositories (infrastructure/) use PrismaService.',
  },
  {
    group: ['../../*/domain', '../../*/domain/**'],
    message:
      "Contexts talk through public application services or events, never through each other's domain.",
  },
];

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs', 'dist/'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'warn',
    },
  },
  {
    // Tests read untyped HTTP bodies (supertest's res.body is `any`).
    files: ['test/**/*.ts', 'src/**/*.int-spec.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
    },
  },
  {
    // reconstitute() rebuilds a stored aggregate without checking rules or recording events.
    // Only the mappers in infrastructure/ may call it; new aggregates use create().
    files: ['src/**/*.ts', 'test/**/*.ts'],
    ignores: ['src/**/infrastructure/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='reconstitute']",
          message:
            'Only infrastructure/ mappers may call reconstitute(). Use create() for new aggregates; load existing ones through a repository.',
        },
      ],
    },
  },
  {
    // Prisma stays in infrastructure/ (CLAUDE.md): no Prisma types elsewhere, and only
    // repositories touch PrismaService. src/prisma/ is PrismaService itself.
    // Must come before the domain block: for domain files that block replaces this one.
    files: ['src/**/*.ts'],
    ignores: ['src/**/infrastructure/**', 'src/prisma/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: outsideInfrastructure,
        },
      ],
    },
  },
  {
    // application/ moves to packages/application (ADR-015, plan-offline.md O1.6), which runs on
    // the phone too: no Node modules. Ids come from the IdGenerator port, the time from Clock.
    // Must come after the Prisma block: for application files it replaces that block.
    files: ['src/**/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: builtinModules.map((name) => ({
            name,
            message:
              'application/ runs on the phone too: no Node modules. Use a port (IdGenerator, Clock).',
          })),
          patterns: [
            ...outsideInfrastructure,
            {
              group: ['node:*'],
              message:
                'application/ runs on the phone too: no Node modules. Use a port (IdGenerator, Clock).',
            },
          ],
        },
      ],
    },
  },
  {
    // infrastructure/ → domain/, plus the application/ query interfaces it implements
    // (application/*-queries.ts). Nothing else from application/, nothing from api/ (CLAUDE.md).
    // Must come after the Prisma block: for infrastructure files that block does not apply.
    files: ['src/**/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              // A regex: with gitignore-style groups, '!' cannot re-include a file whose parent
              // folder already matched (e.g. @quizslayer/application/card-library/*-queries).
              regex: '^(?!.*-queries$).*(^|/)application(/|$)',
              message:
                'infrastructure/ may import domain/ and application/*-queries only.',
            },
            {
              group: ['**/api', '**/api/**'],
              message:
                'infrastructure/ may import domain/ and application/*-queries only.',
            },
            {
              group: ['../../*/domain', '../../*/domain/**'],
              message:
                "Contexts talk through public application services or events, never through each other's domain.",
            },
          ],
        },
      ],
    },
  },
  {
    // Keep the framework out of the domain (CLAUDE.md). Never disable this rule.
    // The '../../' patterns assume domain/ stays flat. If it gets subfolders,
    // switch to eslint-plugin-boundaries or dependency-cruiser.
    files: ['src/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@nestjs/*',
                '@prisma/*',
                'class-validator',
                'class-transformer',
                'express',
              ],
              message:
                'domain/ must be pure TypeScript: no Nest, Prisma, Express or validation libraries.',
            },
            {
              group: [
                '**/application',
                '**/application/**',
                '**/infrastructure',
                '**/infrastructure/**',
                '**/api',
                '**/api/**',
              ],
              message:
                'domain/ must not import from application/, infrastructure/ or api/. Dependencies point inward.',
            },
            {
              group: ['../../*', '../../**'],
              message:
                'domain/ must not leave its bounded context. Talk to other contexts through public application services or events.',
            },
          ],
        },
      ],
    },
  },
  // Contexts do not import each other's domain, now that it lives in @quizslayer/domain
  // (ADR-015). A separate rule name, so it adds to the no-restricted-imports blocks above.
  ...CONTEXTS.map((context) => ({
    files: [`src/${context}/**/*.ts`],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: CONTEXTS.filter((c) => c !== context).flatMap((c) => [
                `@quizslayer/domain/${c}`,
                `@quizslayer/domain/${c}/**`,
              ]),
              message:
                "Contexts talk through public application services or events, never through each other's domain.",
            },
          ],
        },
      ],
    },
  })),
);
