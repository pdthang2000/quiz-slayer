import { type TransactionRunner } from '@quizslayer/application/shared/transaction-runner';
import type {
  DailySessionId,
  QuestionId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import { QuestionNote } from '@quizslayer/domain/daily-practice/question-note';
import type {
  DailySessionRepository,
  QuestionNoteRepository,
} from '@quizslayer/domain/daily-practice/repositories';
import { DailySessionNotFound } from './errors';

/**
 * DP-41, DP-45: writes the note on a question answered in that session, also on a closed
 * set (DP-68). DP-46: empty text removes it. DP-50: `version` is the one the screen showed.
 * The session is only read; the note is the one aggregate changed.
 */
export class WriteQuestionNote {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly sessions: DailySessionRepository,
    private readonly notes: QuestionNoteRepository,
  ) {}

  execute(input: {
    userId: UserId;
    sessionId: DailySessionId;
    questionId: QuestionId;
    text: string;
    version: number;
  }): Promise<{ text: string | null; version: number }> {
    return this.transactions.run(async () => {
      const session = await this.sessions.findById(
        input.userId,
        input.sessionId,
      );
      if (!session) throw new DailySessionNotFound(input.sessionId);
      session.assertCanWriteNote(input.questionId);

      const note =
        (await this.notes.find(input.userId, input.questionId)) ??
        QuestionNote.none(input.userId, input.questionId);
      note.write(input.text, input.version);
      if (!note.isStored && note.text === null) {
        return { text: null, version: 0 }; // nothing to remove
      }
      if (note.isStored) await this.notes.save(note);
      else await this.notes.add(note);
      return { text: note.text, version: note.version + 1 };
    });
  }
}
