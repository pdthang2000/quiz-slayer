import { type Clock } from '@quizslayer/application/shared/clock';
import { type Outbox } from '@quizslayer/application/shared/outbox';
import { type TransactionRunner } from '@quizslayer/application/shared/transaction-runner';
import type { QuizFeedback } from '@quizslayer/domain/daily-practice/daily-session';
import type {
  DailySessionId,
  QuizId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import type { DailySessionRepository } from '@quizslayer/domain/daily-practice/repositories';
import { DailySessionNotFound } from './errors';

/**
 * DP-03, DP-20, DP-21, DP-23, DP-29: answers one quiz of a session (a whole group at once,
 * G-7). The session and its events (QuizAnswered → QuizProgress) commit together (B-10).
 * DP-33, DP-52: `timeZone` (X-Time-Zone) decides the day of the answer.
 */
export class AnswerQuiz {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly sessions: DailySessionRepository,
    private readonly outbox: Outbox,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    userId: UserId;
    sessionId: DailySessionId;
    quizId: QuizId;
    choices: number[];
    timeZone?: string;
  }): Promise<QuizFeedback> {
    const feedback = await this.transactions.run(async () => {
      const session = await this.sessions.findById(
        input.userId,
        input.sessionId,
      );
      if (!session) throw new DailySessionNotFound(input.sessionId);
      const result = session.answerQuiz(
        input.quizId,
        input.choices,
        this.clock.now(),
        input.timeZone,
      );
      await this.sessions.save(session);
      await this.outbox.add(session.pullEvents());
      return result;
    });
    this.outbox.deliverSoon();
    return feedback;
  }
}
