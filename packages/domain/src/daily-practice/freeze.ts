import { LocalDate } from './local-date';
import { QCOINS, streakMonths } from './qcoins';
import { streakLength } from './streak';
import type { TrackId } from './ids';

/** Which streak (DP-19): the overall one, or one track's. */
export type StreakScope = 'overall' | TrackId;

/** One streak's days, as Daily Practice stores them. */
export type StreakDays = {
  /** Days with a finished set, plus days already unfrozen for this streak (ADR-020). */
  counted: Iterable<string>;
  /** Days whose set was started and not finished (DP-52, DP-83). */
  started: Iterable<string>;
};

/** A streak that a gap of 1–2 missed days has frozen today (DP-72, DP-73). */
export type FrozenStreak = {
  scope: StreakScope;
  /** The streak's length before the gap: what the 🧊 shows (DP-84, SOC-06). */
  length: number;
  /** The missed days, oldest first. */
  missedDays: string[];
};

/**
 * Is this streak frozen today, with today the last chance to unfreeze it?
 * - A day is missed once it can no longer be finished: at its own end if it was never
 *   started, at the end of the next day if it was (DP-52, DP-83: finishing beats paying).
 * - Frozen = the last run of missed days is 1 or 2 days long (DP-72), comes right after a
 *   counted day, and became final yesterday, so today is the day of return (DP-82).
 *   Sun ✓ Mon —            today Tue → frozen, missed [Mon]
 *   Sun ✓ Mon — Tue —      today Wed → frozen, missed [Mon, Tue]
 *   Sun ✓ Mon — Tue — Wed — today Thu → null: gap of 3, the streak is gone (DP-06)
 *   Sun ✓ Mon — Tue ✓      today Wed → null: Tue was the day of return (DP-82)
 *   Sun ✓ Mon 3/10         today Tue → null: Mon can still be finished (DP-83)
 *   Sun ✓ Mon 3/10 Tue ✓   today Wed → frozen, missed [Mon] (DP-83: final at the end of Tue)
 */
export function frozenStreak(
  scope: StreakScope,
  days: StreakDays,
  today: LocalDate,
): FrozenStreak | null {
  const counted = new Set(days.counted);
  const started = new Set(days.started);
  const yesterday = today.addDays(-1);

  let last: LocalDate;
  if (!counted.has(yesterday.value)) {
    if (started.has(yesterday.value)) return null; // still finishable today (DP-52)
    last = yesterday;
  } else {
    // Yesterday counted: only a started day before it can have become final yesterday.
    const before = today.addDays(-2);
    if (counted.has(before.value) || !started.has(before.value)) return null;
    last = before;
  }

  const missed: string[] = [];
  let day = last;
  while (!counted.has(day.value)) {
    missed.unshift(day.value);
    if (missed.length > 2) return null; // DP-72: 3 or more → gone
    day = day.addDays(-1);
  }
  // `day` is the counted day just before the gap; the streak ending there.
  const length = streakLength(counted, day);
  return length > 0 ? { scope, length, missedDays: missed } : null;
}

/**
 * DP-77, DP-78, DP-84: one Unfreeze saves every frozen streak, for
 * U × months of the longest frozen streak × missed days.
 *   🔥40 (2 months), Mon missed       → 150 × 2 × 1 = 300
 *   🔥40, Mon + Tue missed            → 150 × 2 × 2 = 600
 *   🔥120 (4 months), Mon + Tue missed → 1200
 * Missed days = the distinct days missed by any frozen streak (DP-78, Q-61 (a), Jackkie).
 */
export function unfreezePrice(frozen: readonly FrozenStreak[]): number {
  return unfreezeOffer(frozen)?.price ?? 0;
}

/** DP-84, W15: what the Unfreeze banner shows; null when nothing is frozen. */
export type UnfreezeOffer = {
  /** The longest frozen streak: the one the price is computed from (DP-78). */
  streakDays: number;
  /** The distinct days missed by any frozen streak (Q-61). */
  missedDays: number;
  price: number;
};

export function unfreezeOffer(
  frozen: readonly FrozenStreak[],
): UnfreezeOffer | null {
  if (frozen.length === 0) return null;
  const streakDays = Math.max(...frozen.map((f) => f.length));
  const missedDays = new Set(frozen.flatMap((f) => f.missedDays)).size;
  return {
    streakDays,
    missedDays,
    price: QCOINS.UNFREEZE_PER_MONTH * streakMonths(streakDays) * missedDays,
  };
}
