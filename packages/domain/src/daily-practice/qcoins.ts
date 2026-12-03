/**
 * QCoin amounts, constants in the domain (DP-81: "for now"; a change is a code change with
 * its rule and test). ADR-020.
 */
export const QCOINS = {
  /** X, DP-80, DP-81: the check-in, once a day. */
  CHECK_IN: 5,
  /** Y, DP-75, DP-81: the first finished set of a day. */
  FIRST_SET: 10,
  /** I, DP-76: each further finished set of the same day. */
  EXTRA_SET: 2,
  /** U, DP-77: the Unfreeze price per month of streak, per missed day. */
  UNFREEZE_PER_MONTH: 150,
} as const;

/** DP-77: a month of streak is 30 days, rounded up (days 1–30 = 1 month, 31–60 = 2). */
export const streakMonths = (days: number): number => Math.ceil(days / 30);
