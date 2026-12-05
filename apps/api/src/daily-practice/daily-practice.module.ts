import { Inject, Module, type OnModuleInit } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CardLibraryModule } from '../card-library/card-library.module';
import { IdentityModule } from '../identity/identity.module';
import { QuestionBankModule } from '../question-bank/question-bank.module';
import { HasAccount } from '@quizslayer/application/identity/has-account';
import { EarnQCoinsForFinishedSet } from '@quizslayer/application/daily-practice/earn-qcoins-for-finished-set';
import type { AccountCheck } from '@quizslayer/application/daily-practice/account-check';
import { PrismaQCoinWalletRepository } from './infrastructure/prisma-qcoin-wallet.repository';
import { type OutboxHandlers } from '@quizslayer/application/shared/outbox';
import { OUTBOX_HANDLERS } from '../shared/shared.tokens';
import { PracticeController } from './api/practice.controller';
import { QCoinsController } from './api/qcoins.controller';
import {
  CheckIn,
  Unfreeze,
} from '@quizslayer/application/daily-practice/qcoin-commands';
import { PracticeErrorFilter } from './api/practice-error.filter';
import { AnswerQuiz } from '@quizslayer/application/daily-practice/answer-quiz';
import { ApplyQuizAnswered } from '@quizslayer/application/daily-practice/apply-quiz-answered';
import { DeleteNotesOfQuestions } from '@quizslayer/application/daily-practice/delete-notes-of-questions';
import {
  GetDailySession,
  GetToday,
  GetTrackBestStreak,
  ListTrackHistory,
  ListTrackOptions,
  ListTracks,
} from '@quizslayer/application/daily-practice/queries';
import { SaveQuestionAsCard } from '@quizslayer/application/daily-practice/save-question-as-card';
import { SessionReader } from '@quizslayer/application/daily-practice/session-reader';
import { StartDailySession } from '@quizslayer/application/daily-practice/start-daily-session';
import {
  AddTrack,
  ChangeTrackSettings,
  RemoveTrack,
} from '@quizslayer/application/daily-practice/track-commands';
import { WriteQuestionNote } from '@quizslayer/application/daily-practice/write-question-note';
import {
  ACCOUNT_CHECK,
  DAILY_PRACTICE_QUERIES,
  DAILY_SESSION_REPOSITORY,
  QCOIN_WALLET_REPOSITORY,
  QUESTION_NOTE_REPOSITORY,
  QUIZ_PROGRESS_REPOSITORY,
  TRACK_REPOSITORY,
} from './daily-practice.tokens';
import type {
  DailySessionFinished,
  QuizAnswered,
} from '@quizslayer/domain/daily-practice/events';
import { PrismaDailyPracticeQueries } from './infrastructure/prisma-daily-practice.queries';
import {
  PrismaDailySessionRepository,
  PrismaQuestionNoteRepository,
  PrismaQuizProgressRepository,
  PrismaTrackRepository,
} from './infrastructure/prisma-practice.repositories';
import { useCase } from '../shared/use-case.provider';
import { CLOCK } from '../shared/shared.tokens';
import { ID_GENERATOR } from '../shared/shared.tokens';
import { OUTBOX } from '../shared/shared.tokens';
import { TRANSACTION_RUNNER } from '../shared/shared.tokens';
import {
  GetQuizzesForPractice,
  ListPoolQuizIds,
  ListQuestionTags,
} from '@quizslayer/application/question-bank/queries';
import { CreateCard } from '@quizslayer/application/card-library/create-card';

/** Daily Practice (core). ADR-013. Uses Question Bank (pools) and Card Library (createCard). */
@Module({
  imports: [QuestionBankModule, CardLibraryModule, IdentityModule],
  controllers: [PracticeController, QCoinsController],
  providers: [
    { provide: TRACK_REPOSITORY, useClass: PrismaTrackRepository },
    {
      provide: DAILY_SESSION_REPOSITORY,
      useClass: PrismaDailySessionRepository,
    },
    {
      provide: QUIZ_PROGRESS_REPOSITORY,
      useClass: PrismaQuizProgressRepository,
    },
    {
      provide: QUESTION_NOTE_REPOSITORY,
      useClass: PrismaQuestionNoteRepository,
    },
    { provide: DAILY_PRACTICE_QUERIES, useClass: PrismaDailyPracticeQueries },
    { provide: APP_FILTER, useClass: PracticeErrorFilter },
    {
      provide: QCOIN_WALLET_REPOSITORY,
      useClass: PrismaQCoinWalletRepository,
    },
    {
      // DP-79: Identity's public query, behind Daily Practice's own port.
      provide: ACCOUNT_CHECK,
      useFactory: (hasAccount: HasAccount): AccountCheck => ({
        hasAccount: (userId) => hasAccount.execute({ userId }),
      }),
      inject: [HasAccount],
    },
    useCase(EarnQCoinsForFinishedSet, [QCOIN_WALLET_REPOSITORY, ACCOUNT_CHECK]),
    useCase(ApplyQuizAnswered, [QUIZ_PROGRESS_REPOSITORY]),
    useCase(DeleteNotesOfQuestions, [QUESTION_NOTE_REPOSITORY]),
    useCase(SessionReader, [QUESTION_NOTE_REPOSITORY]),
    useCase(AnswerQuiz, [
      TRANSACTION_RUNNER,
      DAILY_SESSION_REPOSITORY,
      OUTBOX,
      CLOCK,
    ]),
    useCase(WriteQuestionNote, [
      TRANSACTION_RUNNER,
      DAILY_SESSION_REPOSITORY,
      QUESTION_NOTE_REPOSITORY,
    ]),
    useCase(StartDailySession, [
      TRANSACTION_RUNNER,
      TRACK_REPOSITORY,
      DAILY_SESSION_REPOSITORY,
      QUIZ_PROGRESS_REPOSITORY,
      OUTBOX,
      CLOCK,
      ID_GENERATOR,
      ListPoolQuizIds,
      GetQuizzesForPractice,
      SessionReader,
    ]),
    useCase(SaveQuestionAsCard, [
      TRANSACTION_RUNNER,
      DAILY_SESSION_REPOSITORY,
      QUESTION_NOTE_REPOSITORY,
      CreateCard,
    ]),
    useCase(AddTrack, [
      TRANSACTION_RUNNER,
      TRACK_REPOSITORY,
      OUTBOX,
      ID_GENERATOR,
      ListQuestionTags,
    ]),
    useCase(RemoveTrack, [TRANSACTION_RUNNER, TRACK_REPOSITORY, OUTBOX]),
    useCase(ChangeTrackSettings, [
      TRANSACTION_RUNNER,
      TRACK_REPOSITORY,
      OUTBOX,
    ]),
    useCase(GetToday, [
      DAILY_PRACTICE_QUERIES,
      CLOCK,
      QCOIN_WALLET_REPOSITORY,
      ACCOUNT_CHECK,
    ]),
    useCase(CheckIn, [
      TRANSACTION_RUNNER,
      QCOIN_WALLET_REPOSITORY,
      ACCOUNT_CHECK,
      CLOCK,
    ]),
    useCase(Unfreeze, [
      TRANSACTION_RUNNER,
      QCOIN_WALLET_REPOSITORY,
      DAILY_PRACTICE_QUERIES,
      ACCOUNT_CHECK,
      CLOCK,
    ]),
    useCase(GetDailySession, [DAILY_SESSION_REPOSITORY, CLOCK, SessionReader]),
    useCase(GetTrackBestStreak, [DAILY_PRACTICE_QUERIES, TRACK_REPOSITORY]),
    useCase(ListTrackHistory, [
      DAILY_PRACTICE_QUERIES,
      TRACK_REPOSITORY,
      CLOCK,
    ]),
    useCase(ListTracks, [DAILY_PRACTICE_QUERIES]),
    useCase(ListTrackOptions, [DAILY_PRACTICE_QUERIES, ListQuestionTags]),
  ],
})
export class DailyPracticeModule implements OnModuleInit {
  constructor(
    @Inject(OUTBOX_HANDLERS) private readonly handlers: OutboxHandlers,
    private readonly applyQuizAnswered: ApplyQuizAnswered,
    private readonly deleteNotes: DeleteNotesOfQuestions,
    private readonly earnQCoins: EarnQCoinsForFinishedSet,
  ) {}

  /** Context map: QuizProgress reacts to QuizAnswered through the outbox (B-10). */
  onModuleInit(): void {
    this.handlers.register('QuizAnswered', (event) =>
      this.applyQuizAnswered.handle(event as QuizAnswered),
    );
    // DP-75, DP-76: the wallet reacts to a finished set (ADR-020).
    this.handlers.register('DailySessionFinished', (event) =>
      this.earnQCoins.handle(event as DailySessionFinished),
    );
    // DP-51: Question Bank's event; its type stays there (contexts share no domain).
    this.handlers.register('QuestionsDeleted', (event) =>
      this.deleteNotes.handle(event as unknown as { questionIds: string[] }),
    );
  }
}
