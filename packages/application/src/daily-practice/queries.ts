import { ListQuestionTags } from '../question-bank/queries';
import { type Clock } from '../shared/clock';
import type { StreakScope } from '@quizslayer/domain/daily-practice/freeze';
import type {
  DailySessionId,
  TrackId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import {
  checkTimeZone,
  LocalDate,
} from '@quizslayer/domain/daily-practice/local-date';
import {
  type UnfreezeOffer,
  unfreezeOffer,
} from '@quizslayer/domain/daily-practice/freeze';
import type {
  DailySessionRepository,
  QCoinWalletRepository,
  TrackRepository,
} from '@quizslayer/domain/daily-practice/repositories';
import {
  bestStreak,
  streakLength,
} from '@quizslayer/domain/daily-practice/streak';
import type { AccountCheck } from './account-check';
import type { DailyPracticeQueries } from './daily-practice-queries';
import { DailySessionNotFound, TrackNotFound } from './errors';
import { SessionReader } from './session-reader';
import { UserStreakDays } from './streak-days';
import {
  toSessionSummary,
  toTrackView,
  type DailySessionSummary,
  type DailySessionView,
  type TrackView,
} from './views';

export type TodayTrack = TrackView & {
  /** DP-19: this track's streak (unfrozen days count, DP-73). */
  streak: number;
  /** DP-84: 🧊 and the length it had before the gap, when this streak is frozen today. */
  frozenStreak: number | null;
  /** DP-31: null until Start is tapped today. */
  session: DailySessionSummary | null;
  /** DP-63: yesterday's set while it can still be finished (DP-52). */
  yesterdaySession: DailySessionSummary | null;
};

/** DP-09, DP-19, G-5: the Today screen. */
export type TodayView = {
  day: string;
  overallStreak: number;
  /** DP-84: like TodayTrack.frozenStreak, for the overall streak. */
  overallFrozenStreak: number | null;
  /** DP-69: "Best 21" under the overall streak. */
  overallBestStreak: number;
  tracks: TodayTrack[];
  /** DP-84: the balance in the Today header; null without an account (DP-79). */
  qcoins: { balance: number } | null;
  /**
   * DP-77, DP-78, DP-84: the Unfreeze banner, when a streak is frozen today. `streakDays` is
   * the longest frozen streak, `missedDays` the days paid for, `price` what W15 shows.
   * Null when nothing is frozen, and always without an account (DP-79).
   */
  frozen: UnfreezeOffer | null;
};

/**
 * DP-09, DP-18, DP-19, DP-23, DP-31, DP-63: tracks with today's progress and streaks.
 * DP-72..DP-84 (ADR-020): the QCoin balance and the frozen streaks with the Unfreeze price.
 */
export class GetToday {
  constructor(
    private readonly queries: DailyPracticeQueries,
    private readonly clock: Clock,
    private readonly wallets: QCoinWalletRepository,
    private readonly accounts: AccountCheck,
  ) {}

  async execute(input: {
    userId: UserId;
    timeZone: string | undefined;
  }): Promise<TodayView> {
    const timeZone = checkTimeZone(input.timeZone);
    const now = this.clock.now();
    const today = LocalDate.of(now, timeZone);
    const time = { now, timeZone };
    const [tracks, days, sessions, yesterdays, hasAccount] = await Promise.all([
      this.queries.listActiveTracks(input.userId),
      UserStreakDays.load(this.queries, input.userId),
      this.queries.sessionsOn(input.userId, today),
      this.queries.sessionsOn(input.userId, today.addDays(-1)),
      this.accounts.hasAccount(input.userId),
    ]);
    // DP-79: without an account there is no Freeze, only the streak.
    const frozen = hasAccount
      ? days.frozen(
          tracks.map((t) => t.id),
          today,
        )
      : [];
    const frozenLength = (scope: StreakScope) =>
      frozen.find((f) => f.scope === scope)?.length ?? null;
    const wallet = hasAccount
      ? await this.wallets.find(input.userId, today)
      : null;
    const overall = days.of('overall').counted;
    return {
      day: today.value,
      overallStreak: streakLength(overall, today),
      overallFrozenStreak: frozenLength('overall'),
      overallBestStreak: bestStreak(overall),
      qcoins: hasAccount ? { balance: wallet?.balance ?? 0 } : null,
      frozen: unfreezeOffer(frozen),
      tracks: tracks.map((track) => {
        const session = sessions.find((s) => s.trackId === track.id);
        const yesterday = yesterdays.find(
          (s) => s.trackId === track.id && !s.isFinished,
        );
        return {
          ...toTrackView(track),
          streak: streakLength(days.of(track.id).counted, today),
          frozenStreak: frozenLength(track.id),
          session: session ? toSessionSummary(session, time) : null,
          yesterdaySession: yesterday
            ? toSessionSummary(yesterday, time)
            : null,
        };
      }),
    };
  }
}

/** DP-20, DP-22, DP-26: one session with its quizzes and the answers given. */
export class GetDailySession {
  constructor(
    private readonly sessions: DailySessionRepository,
    private readonly clock: Clock,
    private readonly reader: SessionReader,
  ) {}

  async execute(input: {
    userId: UserId;
    sessionId: DailySessionId;
    timeZone?: string;
  }): Promise<DailySessionView> {
    const session = await this.sessions.findById(input.userId, input.sessionId);
    if (!session) throw new DailySessionNotFound(input.sessionId);
    return this.reader.view(session, {
      now: this.clock.now(),
      timeZone: input.timeZone,
    });
  }
}

/** DP-26: past days of a track with their result, newest first. Removed tracks keep it (DP-15). */
export class ListTrackHistory {
  constructor(
    private readonly queries: DailyPracticeQueries,
    private readonly tracks: TrackRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    userId: UserId;
    trackId: TrackId;
    timeZone?: string;
  }): Promise<DailySessionSummary[]> {
    const track = await this.tracks.findById(input.userId, input.trackId);
    if (!track) throw new TrackNotFound(input.trackId);
    const time = { now: this.clock.now(), timeZone: input.timeZone };
    return (await this.queries.history(input.userId, input.trackId)).map((s) =>
      toSessionSummary(s, time),
    );
  }
}

/**
 * DP-69: "Best: 12 days" in the History header; unfrozen days count (DP-73). Removed tracks
 * keep it (DP-15). DP-84: the days History shows as 🧊.
 */
export class GetTrackBestStreak {
  constructor(
    private readonly queries: DailyPracticeQueries,
    private readonly tracks: TrackRepository,
  ) {}

  async execute(input: {
    userId: UserId;
    trackId: TrackId;
  }): Promise<{ bestStreak: number; unfrozenDays: string[] }> {
    const track = await this.tracks.findById(input.userId, input.trackId);
    if (!track) throw new TrackNotFound(input.trackId);
    const days = await UserStreakDays.load(this.queries, input.userId);
    return {
      bestStreak: bestStreak(days.of(track.id).counted),
      unfrozenDays: days.unfrozenOf(track.id).sort().reverse(),
    };
  }
}

/** DP-09: Settings → Tracks. */
export class ListTracks {
  constructor(private readonly queries: DailyPracticeQueries) {}

  async execute(input: { userId: UserId }): Promise<TrackView[]> {
    return (await this.queries.listActiveTracks(input.userId)).map(toTrackView);
  }
}

export type QuestionTagOption = {
  name: string;
  quizCount: number;
  tracked: boolean;
};

/** G-2: question tags with quizzes, with counts, and whether the user already follows each. */
export class ListTrackOptions {
  constructor(
    private readonly queries: DailyPracticeQueries,
    private readonly questionTags: ListQuestionTags,
  ) {}

  async execute(input: { userId: UserId }): Promise<QuestionTagOption[]> {
    const [tags, tracks] = await Promise.all([
      this.questionTags.execute({ userId: input.userId }),
      this.queries.listActiveTracks(input.userId),
    ]);
    const tracked = new Set(tracks.map((t) => t.tagName));
    return tags.map((t) => ({ ...t, tracked: tracked.has(t.name) }));
  }
}
