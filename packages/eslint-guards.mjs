// @ts-check
// Import guards shared by packages/domain and packages/application (ADR-015).
// Plain objects only: each package's eslint.config.mjs imports its own plugins.
import { builtinModules } from 'node:module';

/** Bounded contexts. A file in one context must not import another context's domain. */
export const CONTEXTS = ['card-library', 'daily-practice', 'identity', 'question-bank', 'social'];

const frameworks = {
  group: [
    '@nestjs/*',
    '@prisma/*',
    'class-validator',
    'class-transformer',
    'express',
    'expo',
    'expo-*',
    'react',
    'react-*',
    'react-native',
    '@react-native/*',
    'node:*',
  ],
  message:
    'The shared core is pure TypeScript: no Nest, Prisma, Expo, React or Node modules. Put the adapter in the app and pass it in through a port.',
};

// Exact names: as gitignore-style patterns, built-ins like 'domain' or 'events' would also
// match path segments ('@quizslayer/domain/...', './events').
const nodeBuiltins = builtinModules
  .filter((name) => !name.startsWith('_'))
  .map((name) => ({
    name,
    message: 'The shared core is pure TypeScript: no Node modules. Pass the adapter in through a port.',
  }));

const apps = {
  group: ['**/apps/**', '@quizslayer/api', '@quizslayer/mobile', '@quizslayer/offline'],
  message: 'The shared core must never import an app.',
};

/**
 * no-restricted-imports patterns for one package.
 * @param {'domain' | 'application'} pkg
 * @param {string} [context] the bounded context of the files the patterns apply to
 */
export function corePatterns(pkg, context) {
  const patterns = [frameworks, apps];
  if (pkg === 'domain') {
    patterns.push({
      group: ['@quizslayer/*'],
      message: '@quizslayer/domain depends on nothing, not even @quizslayer/application.',
    });
  } else {
    patterns.push({
      group: ['@quizslayer/*', '!@quizslayer/domain'],
      message: '@quizslayer/application depends only on @quizslayer/domain.',
    });
  }
  if (context) {
    const others = CONTEXTS.filter((c) => c !== context);
    patterns.push({
      group: [
        ...others.flatMap((c) => [`@quizslayer/domain/${c}`, `@quizslayer/domain/${c}/**`]),
        ...(pkg === 'domain' ? ['../*', '../**'] : []),
      ],
      message:
        "Contexts talk through public application services or events, never through each other's domain.",
    });
  }
  return patterns;
}

/** One config block per context plus one for the rest of src/. */
export function coreImportRules(pkg) {
  return [
    {
      files: ['src/**/*.ts'],
      rules: {
        'no-restricted-imports': ['error', { paths: nodeBuiltins, patterns: corePatterns(pkg) }],
      },
    },
    ...CONTEXTS.map((context) => ({
      files: [`src/${context}/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          { paths: nodeBuiltins, patterns: corePatterns(pkg, context) },
        ],
      },
    })),
    {
      // reconstitute() rebuilds a stored aggregate without checking rules or recording events.
      // Only the apps' infrastructure mappers may call it; the shared core never does.
      files: ['src/**/*.ts'],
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
  ];
}
