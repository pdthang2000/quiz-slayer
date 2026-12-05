import type { DailySession } from '@quizslayer/domain/daily-practice/daily-session';
import type { StreakScope } from '@quizslayer/domain/daily-practice/freeze';
import type { TrackId, UserId } from '@quizslayer/domain/daily-practice/ids';
import type { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import type { Track } from '@quizslayer/domain/daily-practice/track';

// Read port for screens. Infrastructure implements it; it is the only part of
// application/ that infrastructure may import (CLAUDE.md).

export type FinishedDay = { trackId: TrackId; day: string };
/** A day whose set was started and is not finished (yet): DP-52, DP-83. */
export type StartedDay = { trackId: TrackId; day: string };
/** DP-73: a day paid for with an Unfreeze, for one streak (ADR-020). */
export type UnfrozenDay = { scope: StreakScope; day: string };

export interface DailyPracticeQueries {
  /** DP-09: the user's Active tracks, in the order they were added. */
  listActiveTracks(userId: UserId): Promise<Track[]>;
  /** DP-19, DP-23: every day each track's set was finished (streaks, ADR-013). */
  finishedDays(userId: UserId): Promise<FinishedDay[]>;
  /** DP-83: every day a track's set was started and is not finished. */
  startedDays(userId: UserId): Promise<StartedDay[]>;
  /** DP-73, DP-84: the days unfrozen per streak (ADR-020). */
  unfrozenDays(userId: UserId): Promise<UnfrozenDay[]>;
  /** The user's sessions of one day (today overview). */
  sessionsOn(userId: UserId, day: LocalDate): Promise<DailySession[]>;
  /** DP-26: a track's sessions, newest day first. */
  history(userId: UserId, trackId: TrackId): Promise<DailySession[]>;
}
