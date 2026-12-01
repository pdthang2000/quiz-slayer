import { Test } from '@nestjs/testing';
import type { FactoryProvider, Provider, Type } from '@nestjs/common';
import { AppModule } from './app.module';
import { CardLibraryModule } from './card-library/card-library.module';
import { DailyPracticeModule } from './daily-practice/daily-practice.module';
import { QuestionBankModule } from './question-bank/question-bank.module';

// Use cases are plain classes wired by useCase() factory providers (ADR-015, O1.3).
// This builds the whole app without connecting to the database and checks every one of them resolves.
const useCaseProviders = [
  CardLibraryModule,
  QuestionBankModule,
  DailyPracticeModule,
].flatMap((module) =>
  (Reflect.getMetadata('providers', module) as Provider[]).filter(
    (p): p is FactoryProvider => typeof p === 'object' && 'useFactory' in p,
  ),
);

describe('use case wiring', () => {
  it('has a factory provider for each of the 39 use cases', () => {
    expect(useCaseProviders).toHaveLength(39);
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
