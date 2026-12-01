import type { DailySession } from '@quizslayer/domain/daily-practice/daily-session';
import type { QuestionNoteRepository } from '@quizslayer/domain/daily-practice/repositories';
import { toSessionView, type DailySessionView, type ReadTime } from './views';

/** A session as a screen sees it, with the latest note of each answered question (DP-45, DP-48). */
export class SessionReader {
  constructor(private readonly notes: QuestionNoteRepository) {}

  async view(session: DailySession, time: ReadTime): Promise<DailySessionView> {
    const notes = await this.notes.findMany(
      session.userId,
      session.answeredQuestionIds,
    );
    return toSessionView(
      session,
      time,
      new Map(notes.map((n) => [n.questionId, n])),
    );
  }
}
