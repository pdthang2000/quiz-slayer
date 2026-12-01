import { QuestionId } from '../domain/ids';
import type { QuestionNoteRepository } from '../domain/repositories';

/** DP-51: deleting a question deletes its notes. Reacts to Question Bank's QuestionsDeleted. */
export class DeleteNotesOfQuestions {
  constructor(private readonly notes: QuestionNoteRepository) {}

  handle(event: { questionIds: readonly string[] }): Promise<void> {
    return this.notes.deleteOfQuestions(event.questionIds.map(QuestionId));
  }
}
