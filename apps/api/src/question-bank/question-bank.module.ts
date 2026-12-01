import { Module } from '@nestjs/common';
import { ImportQuizSet } from '@quizslayer/application/question-bank/import-quiz-set';
import {
  GetQuizzesForPractice,
  ListPoolQuizIds,
  ListQuestionTags,
} from '@quizslayer/application/question-bank/queries';
import { PrismaQuestionBankQueries } from './infrastructure/prisma-question-bank.queries';
import { PrismaQuizSetRepository } from './infrastructure/prisma-quiz-set.repository';
import {
  QUESTION_BANK_QUERIES,
  QUIZ_SET_REPOSITORY,
} from './question-bank.tokens';
import { useCase } from '../shared/use-case.provider';
import { ID_GENERATOR } from '../shared/shared.tokens';
import { OUTBOX } from '../shared/shared.tokens';
import { TRANSACTION_RUNNER } from '../shared/shared.tokens';

/** Question Bank (supporting). Exports its public application services only. */
@Module({
  providers: [
    { provide: QUIZ_SET_REPOSITORY, useClass: PrismaQuizSetRepository },
    { provide: QUESTION_BANK_QUERIES, useClass: PrismaQuestionBankQueries },
    useCase(ImportQuizSet, [
      QUIZ_SET_REPOSITORY,
      TRANSACTION_RUNNER,
      OUTBOX,
      ID_GENERATOR,
    ]),
    useCase(ListPoolQuizIds, [QUESTION_BANK_QUERIES]),
    useCase(GetQuizzesForPractice, [QUESTION_BANK_QUERIES]),
    useCase(ListQuestionTags, [QUESTION_BANK_QUERIES]),
  ],
  exports: [
    ImportQuizSet,
    ListPoolQuizIds,
    GetQuizzesForPractice,
    ListQuestionTags,
  ],
})
export class QuestionBankModule {}
