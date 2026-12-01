import {
  GetQuizzesForPractice,
  ListPoolQuizIds,
} from '../../question-bank/application/queries';
import { type Clock } from '@quizslayer/application/shared/clock';
import { type IdGenerator } from '@quizslayer/application/shared/id-generator';
import { type Outbox } from '@quizslayer/application/shared/outbox';
import { type TransactionRunner } from '@quizslayer/application/shared/transaction-runner';
import { DailySession } from '@quizslayer/domain/daily-practice/daily-session';
import { buildDailySet } from '@quizslayer/domain/daily-practice/daily-set';
import { TrackIsRemoved } from '@quizslayer/domain/daily-practice/errors';
import {
  DailySessionId,
  QuestionId,
  QuizId,
  type TrackId,
  type UserId,
} from '@quizslayer/domain/daily-practice/ids';
import {
  checkTimeZone,
  LocalDate,
} from '@quizslayer/domain/daily-practice/local-date';
import type { QuizSnapshot } from '@quizslayer/domain/daily-practice/quiz-snapshot';
import type {
  DailySessionRepository,
  QuizProgressRepository,
  TrackRepository,
} from '@quizslayer/domain/daily-practice/repositories';
import { TrackNotFound } from './errors';
import { SessionReader } from './session-reader';
import type { DailySessionView } from './views';

/**
 * DP-31: today's set is chosen when the user taps Start. DP-22: today's set exists → resume.
 * DP-05: today = the phone's calendar day. Steps: daily-practice.md "How a day's set is built".
 */
export class StartDailySession {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly tracks: TrackRepository,
    private readonly sessions: DailySessionRepository,
    private readonly progress: QuizProgressRepository,
    private readonly outbox: Outbox,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly pool: ListPoolQuizIds,
    private readonly quizzes: GetQuizzesForPractice,
    private readonly reader: SessionReader,
  ) {}

  async execute(input: {
    userId: UserId;
    trackId: TrackId;
    timeZone: string | undefined;
  }): Promise<DailySessionView> {
    const timeZone = checkTimeZone(input.timeZone);
    const now = this.clock.now();
    const today = LocalDate.of(now, timeZone);
    const time = { now, timeZone };
    return this.transactions.run(async () => {
      const track = await this.tracks.findById(input.userId, input.trackId);
      if (!track) throw new TrackNotFound(input.trackId);

      const existing = await this.sessions.findByDay(
        input.userId,
        track.id,
        today,
      );
      if (existing) return this.reader.view(existing, time); // DP-22
      if (!track.isActive) throw new TrackIsRemoved(); // DP-15

      // DP-39: one set is built at a time per user, so two tracks can't pick the same quiz.
      await this.sessions.lockUserForDay(input.userId);
      const raced = await this.sessions.findByDay(
        input.userId,
        track.id,
        today,
      );
      if (raced) return this.reader.view(raced, time);

      // 1. Pool: the track's tag, allowed kinds, System + own (DP-11, DP-12, QB-10).
      const poolIds = (
        await this.pool.execute({
          userId: input.userId,
          tagName: track.tagName,
          kinds: track.kinds,
        })
      ).map((id) => QuizId(id));
      const progress = new Map(
        (await this.progress.findMany(input.userId, poolIds)).map((p) => [
          p.quizId,
          p,
        ]),
      );
      // 2–6 (DP-30, DP-34, DP-35, DP-28, DP-14), minus today's other sets (DP-39).
      const set = buildDailySet({
        pool: poolIds.map((quizId) => {
          const p = progress.get(quizId);
          return {
            quizId,
            progress: p && {
              lastAnsweredAt: p.lastAnsweredAt,
              mistake: p.mistake,
            },
          };
        }),
        excluded: await this.sessions.quizIdsOfDay(input.userId, today),
        dailySize: track.dailySize,
        today,
      });

      // 7. Save the chosen quizzes as today's set, with their content (QB-04).
      const content = await this.quizzes.execute({
        userId: input.userId,
        quizIds: set.quizIds,
      });
      const snapshots: QuizSnapshot[] = content.map((q) => ({
        id: QuizId(q.id),
        kind: q.kind,
        passage: q.passage,
        audioUrl: q.audioUrl,
        questions: q.questions.map((x) => ({ ...x, id: QuestionId(x.id) })),
      }));
      const session = DailySession.start({
        id: DailySessionId(this.ids.newId()),
        userId: input.userId,
        trackId: track.id,
        tagName: track.tagName,
        day: today,
        timeZone,
        startedAt: now,
        dailySize: track.dailySize,
        quizzes: snapshots,
      });
      await this.sessions.add(session);
      await this.outbox.add(session.pullEvents());
      return this.reader.view(session, time);
    });
  }
}
