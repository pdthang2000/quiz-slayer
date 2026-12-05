import { Test } from '@nestjs/testing';
import type { FactoryProvider, Provider, Type } from '@nestjs/common';
import { AppModule } from './app.module';
import { CardLibraryModule } from './card-library/card-library.module';
import { DailyPracticeModule } from './daily-practice/daily-practice.module';
import { IdentityModule } from './identity/identity.module';
import { QuestionBankModule } from './question-bank/question-bank.module';
import { SocialModule } from './social/social.module';

// Use cases are plain classes wired by useCase() factory providers (ADR-015, O1.3).
// This builds the whole app without connecting to the database and checks every one of them resolves.
const useCaseProviders = [
  CardLibraryModule,
  QuestionBankModule,
  DailyPracticeModule,
  IdentityModule,
  SocialModule,
].flatMap((module) =>
  (Reflect.getMetadata('providers', module) as Provider[]).filter(
    // A use case is provided under its own class; port adapters use a token (e.g. ACCOUNT_CHECK).
    (p): p is FactoryProvider =>
      typeof p === 'object' &&
      'useFactory' in p &&
      typeof p.provide === 'function',
  ),
);

describe('use case wiring', () => {
  it('has a factory provider for each of the 47 use cases', () => {
    expect(useCaseProviders).toHaveLength(47);
  });

  it('builds every use case with its dependencies', async () => {
    // compile() builds the providers without onModuleInit, so Prisma never connects.
    const app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    for (const { provide } of useCaseProviders) {
      const type = provide as Type;
      expect(app.get(type, { strict: false })).toBeInstanceOf(type);
    }
    await app.close();
  });
});
