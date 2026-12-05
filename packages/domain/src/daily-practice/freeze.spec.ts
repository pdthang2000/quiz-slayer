import {
  frozenStreak,
  unfreezeOffer,
  unfreezePrice,
  type FrozenStreak,
} from './freeze';
import { TrackId } from './ids';
import { LocalDate } from './local-date';
import { bestStreak, streakLength } from './streak';

// 2026-11-01 is a Sunday.
const SUN = '2026-11-01';
const MON = '2026-11-02';
const TUE = '2026-11-03';
const WED = '2026-11-04';
const THU = '2026-11-05';
const day = (value: string) => LocalDate.parse(value);

/** `n` consecutive days ending on `last`. */
const run = (last: string, n: number) =>
  Array.from({ length: n }, (_, i) => day(last).addDays(-i).value);

const frozen = (counted: string[], today: string, started: string[] = []) =>
  frozenStreak('overall', { counted, started }, day(today));

describe('Freeze (frozenStreak)', () => {
  it('DP-72: a gap of 1 missed day freezes the streak', () => {
    expect(frozen(run(SUN, 12), TUE)).toEqual({
      scope: 'overall',
      length: 12,
      missedDays: [MON],
    });
  });

  it('DP-72: a gap of 2 missed days freezes the streak', () => {
    expect(frozen(run(SUN, 12), WED)?.missedDays).toEqual([MON, TUE]);
  });

  it("DP-72: a gap of 3 or more can't be unfrozen: the streak resets (DP-06)", () => {
    expect(frozen(run(SUN, 12), THU)).toBeNull();
  });

  it('DP-72: no gap, no freeze', () => {
    expect(frozen(run(MON, 12), TUE)).toBeNull();
    expect(frozen(run(TUE, 12), TUE)).toBeNull();
  });

  it('DP-82: only on the day of return; the next day it is too late', () => {
    // HSK4 🔥40 · Mon — · Tue: back, finish set, don't pay → Wed: too late
    const counted = [...run(SUN, 40), TUE];
    expect(frozen(counted, TUE)).not.toBeNull();
    expect(frozen(counted, WED)).toBeNull();
    // Thu: too late; the streak is Tue, Wed, Thu = 3
    expect(streakLength([...counted, WED, THU], day(THU))).toBe(3);
    expect(frozen([...counted, WED, THU], THU)).toBeNull();
  });

  it('DP-82: a 2-day gap is offered only on the day after it (Wed), not later', () => {
    expect(frozen(run(SUN, 40), WED)?.length).toBe(40);
    expect(frozen(run(SUN, 40), THU)).toBeNull();
  });

  it('DP-83: a started set can still be finished, so the day is not missed yet', () => {
    // Mon started 3/10 · Tue: 🔥0 + "Finish yesterday's set" (no Unfreeze)
    expect(frozen(run(SUN, 12), TUE, [MON])).toBeNull();
  });

  it('DP-83: once the next day ends unfinished, the day is missed and the offer opens', () => {
    // Mon started · Tue ends unfinished → Wed: frozen, Unfreeze offered only on Wed
    expect(frozen(run(SUN, 12), WED, [MON])?.missedDays).toEqual([MON, TUE]);
    // …also when Tue's own set was finished: Mon became final at the end of Tue.
    expect(frozen([...run(SUN, 12), TUE], WED, [MON])?.missedDays).toEqual([
      MON,
    ]);
    expect(frozen([...run(SUN, 12), TUE, WED], THU, [MON])).toBeNull();
  });

  it('DP-73: after an Unfreeze, the paid days count, so the streak goes on', () => {
    // Sun ✓ 🔥12 · Mon — → frozen · Tue: Unfreeze → Tue ✓ → 🔥14 (Mon counted, not finished)
    const counted = [...run(SUN, 12), MON, TUE];
    expect(streakLength(counted, day(TUE))).toBe(14);
    expect(bestStreak(counted)).toBe(14);
    expect(frozen(counted, TUE)).toBeNull();
  });
});

describe('Unfreeze price', () => {
  const streak = (length: number, missedDays: string[], scope = 'overall') =>
    ({ scope, length, missedDays }) as FrozenStreak;

  it('DP-77: U × months of the streak, a month is 30 days rounded up', () => {
    expect(unfreezePrice([streak(20, [MON])])).toBe(150);
    expect(unfreezePrice([streak(30, [MON])])).toBe(150);
    expect(unfreezePrice([streak(45, [MON])])).toBe(300);
    expect(unfreezePrice([streak(120, [MON])])).toBe(600);
  });

  it('DP-84: a gap of 2 days costs two prices', () => {
    expect(unfreezePrice([streak(40, [MON])])).toBe(300);
    expect(unfreezePrice([streak(40, [MON, TUE])])).toBe(600);
    expect(unfreezePrice([streak(120, [MON, TUE])])).toBe(1200);
  });

  it('DP-78: one price for every frozen streak, from the longest', () => {
    const hsk4 = TrackId('11111111-1111-4111-8111-111111111111');
    const toeic = TrackId('22222222-2222-4222-8222-222222222222');
    // HSK4 🔥40 · TOEIC 🔥100 · Overall 🔥100; Mon missed on every track → 600
    expect(
      unfreezePrice([
        streak(40, [MON], hsk4),
        streak(100, [MON], toeic),
        streak(100, [MON]),
      ]),
    ).toBe(600);
  });

  it('DP-78: pays for the distinct days missed by any frozen streak (Q-61)', () => {
    const toeic = TrackId('22222222-2222-4222-8222-222222222222');
    // Overall 🔥100 missed Mon (HSK4 done Tue) · TOEIC 🔥100 missed Mon + Tue → Mon, Tue → 2 × 600
    expect(
      unfreezePrice([streak(100, [MON]), streak(100, [MON, TUE], toeic)]),
    ).toBe(1200);
  });

  it('DP-84: the banner shows the longest frozen streak, the missed days and the price', () => {
    const toeic = TrackId('22222222-2222-4222-8222-222222222222');
    expect(unfreezeOffer([])).toBeNull();
    expect(
      unfreezeOffer([streak(100, [MON]), streak(40, [MON, TUE], toeic)]),
    ).toEqual({ streakDays: 100, missedDays: 2, price: 1200 });
  });
});
