import { type QuizId, UserId } from '@quizslayer/domain/question-bank/ids';
import type { QuizKind } from '@quizslayer/domain/question-bank/quiz-kind';
import type {
  QuestionBankQueries,
  QuestionTagWithCount,
  QuizContent,
} from './question-bank-queries';

// The Question Bank's public application services (context map: pools read by Daily
// Practice). Other contexts use these classes, never the tables. They take plain strings
// for ids, so callers don't need this context's id types.

/** DP-11, DP-12, QB-10 */
export class ListPoolQuizIds {
  constructor(private readonly queries: QuestionBankQueries) {}

  execute(input: {
    userId: string;
    tagName: string;
    kinds: readonly QuizKind[];
  }): Promise<QuizId[]> {
    return this.queries.poolQuizIds(
      UserId(input.userId),
      input.tagName,
      input.kinds,
    );
  }
}

/** QB-04: what Daily Practice copies into a session's snapshot. */
export class GetQuizzesForPractice {
  constructor(private readonly queries: QuestionBankQueries) {}

  execute(input: {
    userId: string;
    quizIds: readonly string[];
  }): Promise<QuizContent[]> {
    return this.queries.quizzesByIds(
      UserId(input.userId),
      input.quizIds as QuizId[],
    );
  }
}

/** G-2 */
export class ListQuestionTags {
  constructor(private readonly queries: QuestionBankQueries) {}

  execute(input: { userId: string }): Promise<QuestionTagWithCount[]> {
    return this.queries.tagsWithCounts(UserId(input.userId));
  }
}
