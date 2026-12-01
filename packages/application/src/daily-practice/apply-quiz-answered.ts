import type { QuizAnswered } from '@quizslayer/domain/daily-practice/events';
import { QuizProgress } from '@quizslayer/domain/daily-practice/quiz-progress';
import type { QuizProgressRepository } from '@quizslayer/domain/daily-practice/repositories';

/**
 * DP-27, DP-33, DP-37: QuizProgress reacts to QuizAnswered (context map), delivered by the
 * outbox after the answer commits. Runs in the relay's transaction. Idempotent: the same
 * session's answer applied twice changes nothing (B-10 delivers at least once).
 */
export class ApplyQuizAnswered {
  constructor(private readonly progress: QuizProgressRepository) {}

  async handle(event: QuizAnswered): Promise<void> {
    const existing = await this.progress.find(event.userId, event.quizId);
    if (!existing) {
      await this.progress.add(QuizProgress.firstAnswer(event));
      return;
    }
    if (existing.apply(event)) await this.progress.save(existing);
  }
}
