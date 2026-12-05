import {
  type FrozenStreak,
  frozenStreak,
  type StreakDays,
  type StreakScope,
} from '@quizslayer/domain/daily-practice/freeze';
import type { TrackId, UserId } from '@quizslayer/domain/daily-practice/ids';
import type { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import type {
  DailyPracticeQueries,
  FinishedDay,
  StartedDay,
  UnfrozenDay,
} from './daily-practice-queries';

/**
 * The days behind each streak (DP-19, ADR-020): counted days = finished days plus the days
 * unfrozen for that streak (DP-73); started days = sets started and not finished (DP-83).
 *   overall: days with any finished set + days unfrozen for `overall`
 *   a track: its finished days + days unfrozen for that track
 */
export class UserStreakDays {
  private constructor(
    private readonly finished: FinishedDay[],
    private readonly started: StartedDay[],
    private readonly unfrozen: UnfrozenDay[],
  ) {}

  static async load(
    queries: DailyPracticeQueries,
    userId: UserId,
  ): Promise<UserStreakDays> {
    const [finished, started, unfrozen] = await Promise.all([
      queries.finishedDays(userId),
      queries.startedDays(userId),
      queries.unfrozenDays(userId),
    ]);
    return new UserStreakDays(finished, started, unfrozen);
  }

  of(scope: StreakScope): StreakDays {
    const ofScope = (d: { trackId: TrackId }) =>
      scope === 'overall' || d.trackId === scope;
    return {
      counted: [
        ...this.finished.filter(ofScope).map((d) => d.day),
        ...this.unfrozen.filter((u) => u.scope === scope).map((u) => u.day),
      ],
      started: this.started.filter(ofScope).map((d) => d.day),
    };
  }

  /** DP-84: the days History shows as 🧊 for one streak. */
  unfrozenOf(scope: StreakScope): string[] {
    return this.unfrozen.filter((u) => u.scope === scope).map((u) => u.day);
  }

  /** DP-72, DP-78: the overall streak and each active track's that are frozen today. */
  frozen(trackIds: readonly TrackId[], today: LocalDate): FrozenStreak[] {
    const scopes: StreakScope[] = ['overall', ...trackIds];
    return scopes
      .map((scope) => frozenStreak(scope, this.of(scope), today))
      .filter((f): f is FrozenStreak => f !== null);
  }
}
