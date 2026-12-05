import {
  NotEnoughQCoins,
  QCoinWalletChanged,
  UnfreezePriceChanged,
} from '@quizslayer/domain/daily-practice/errors';
import {
  DailySessionId,
  TrackId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import type { QCoinWalletRepository } from '@quizslayer/domain/daily-practice/repositories';
import type { Track } from '@quizslayer/domain/daily-practice/track';
import type {
  DailyPracticeQueries,
  FinishedDay,
  StartedDay,
} from './daily-practice-queries';
import { CheckIn, Unfreeze } from './qcoin-commands';
import { GetToday } from './queries';

const jackkie = UserId('11111111-1111-4111-8111-111111111111');
const demo = UserId('00000000-0000-4000-8000-000000000001');
const hsk4 = TrackId('22222222-2222-4222-8222-222222222222');
const toeic = TrackId('44444444-4444-4444-8444-444444444444');
const UTC = 'UTC';

/** Days from `from` to `to`, both included: days('2026-11-01', '2026-11-08') → 8 days. */
function days(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = LocalDate.parse(from); d.value <= to; d = d.addDays(1))
    out.push(d.value);
  return out;
}

/** A wallet with `balance` QCoins, earned by finished sets long ago (10 each). */
function walletWith(balance: number): QCoinWallet {
  const wallet = QCoinWallet.open(jackkie);
  const start = LocalDate.parse('2026-01-01');
  for (let i = 0; wallet.balance < balance; i++)
    wallet.earnForFinishedSet(
      DailySessionId(`00000000-0000-4000-8000-${String(i).padStart(12, '0')}`),
      start.addDays(i),
    );
  return wallet;
}

function setup(options: {
  today: string;
  finished?: FinishedDay[];
  started?: StartedDay[];
  wallet?: QCoinWallet;
  race?: boolean;
}) {
  const stored = new Map<string, QCoinWallet>();
  if (options.wallet) stored.set(jackkie, options.wallet);
  let race = options.race ?? false;
  const wallets: QCoinWalletRepository = {
    find: (userId) => Promise.resolve(stored.get(userId) ?? null),
    add: (w) => {
      if (race) {
        // Another request opened the app at the same moment and stored its check-in first.
        race = false;
        const other = QCoinWallet.open(w.userId);
        other.checkIn(LocalDate.parse(options.today));
        stored.set(w.userId, other);
        return Promise.reject(new QCoinWalletChanged());
      }
      stored.set(w.userId, w);
      return Promise.resolve();
    },
    save: (w) => Promise.resolve(void stored.set(w.userId, w)),
  };
  const queries: DailyPracticeQueries = {
    listActiveTracks: () =>
      Promise.resolve(
        [hsk4, toeic].map((id) => ({
          id,
          tagName: 'x',
          kinds: [],
          dailySize: 10,
          version: 1,
        })) as unknown as Track[],
      ),
    finishedDays: () => Promise.resolve(options.finished ?? []),
    startedDays: () => Promise.resolve(options.started ?? []),
    unfrozenDays: () =>
      Promise.resolve(
        (stored.get(jackkie)?.newEntries ?? []).flatMap(
          (e) => e.unfrozen ?? [],
        ),
      ),
    sessionsOn: () => Promise.resolve([]),
    history: () => Promise.resolve([]),
  };
  const accounts = {
    hasAccount: (id: UserId) => Promise.resolve(id === jackkie),
  };
  const clock = { now: () => new Date(`${options.today}T12:00:00Z`) };
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  return {
    checkIn: new CheckIn(transactions, wallets, accounts, clock),
    unfreeze: new Unfreeze(transactions, wallets, queries, accounts, clock),
    today: (userId = jackkie) =>
      new GetToday(queries, clock, wallets, accounts).execute({
        userId,
        timeZone: UTC,
      }),
  };
}

const finishedOn = (trackId: TrackId, list: string[]) =>
  list.map((day) => ({ trackId, day }));

describe('Check-in', () => {
  it('DP-80: the first open of the day earns 5; a second open that day earns 0', async () => {
    const { checkIn } = setup({ today: '2026-12-03' });
    expect(await checkIn.execute({ userId: jackkie, timeZone: UTC })).toEqual({
      earned: 5,
      balance: 5,
    });
    expect(await checkIn.execute({ userId: jackkie, timeZone: UTC })).toEqual({
      earned: 0,
      balance: 5,
    });
  });

  it('DP-80: two first opens at the same moment earn 5 once', async () => {
    const { checkIn } = setup({ today: '2026-12-03', race: true });
    expect(await checkIn.execute({ userId: jackkie, timeZone: UTC })).toEqual({
      earned: 0,
      balance: 5,
    });
  });

  it('DP-79: without an account a check-in earns nothing and Today shows no QCoins', async () => {
    const { checkIn, today } = setup({ today: '2026-12-03' });
    expect(await checkIn.execute({ userId: demo, timeZone: UTC })).toEqual({
      earned: 0,
      balance: 0,
    });
    expect((await today(demo)).qcoins).toBeNull();
  });
});

describe('Freeze on Today and Unfreeze', () => {
  // HSK4 finished Nov 1..8 (🔥8), Mon Nov 9 missed, today Tue Nov 10: day of return.
  const missedMon = {
    today: '2026-11-10',
    finished: finishedOn(hsk4, days('2026-11-01', '2026-11-08')),
  };

  it('DP-84: Today shows the balance, 🧊 with the length, and the price (150 × 1 month × 1 day)', async () => {
    const view = await setup({ ...missedMon, wallet: walletWith(200) }).today();
    expect(view.qcoins).toEqual({ balance: 200 });
    expect(view.overallStreak).toBe(0);
    expect(view.overallFrozenStreak).toBe(8);
    expect(view.tracks.map((t) => [t.streak, t.frozenStreak])).toEqual([
      [0, 8],
      [0, null],
    ]);
    expect(view.frozen).toEqual({ streakDays: 8, missedDays: 1, price: 150 });
  });

  it('DP-79: without an account there is no Freeze, only the streak', async () => {
    const view = await setup(missedMon).today(demo);
    expect(view.frozen).toBeNull();
    expect(view.overallFrozenStreak).toBeNull();
  });

  it('DP-73, DP-78: one Unfreeze pays and every frozen streak continues', async () => {
    const t = setup({ ...missedMon, wallet: walletWith(200) });
    await t.unfreeze.execute({
      userId: jackkie,
      timeZone: UTC,
      expectedPrice: 150,
    });
    const view = await t.today();
    expect(view.qcoins).toEqual({ balance: 50 });
    expect(view.frozen).toBeNull();
    expect(view.overallStreak).toBe(9);
    expect(view.tracks[0].streak).toBe(9);
    expect(view.overallBestStreak).toBe(9); // DP-69: paid days count in Best
  });

  it('DP-84, W18: a price that changed since the user confirmed it is refused', async () => {
    const t = setup({ ...missedMon, wallet: walletWith(200) });
    await expect(
      t.unfreeze.execute({
        userId: jackkie,
        timeZone: UTC,
        expectedPrice: 300,
      }),
    ).rejects.toThrow(UnfreezePriceChanged);
  });

  it('DP-84, W16: not enough QCoins → nothing is paid', async () => {
    const t = setup({ ...missedMon, wallet: walletWith(120) });
    await expect(
      t.unfreeze.execute({
        userId: jackkie,
        timeZone: UTC,
        expectedPrice: 150,
      }),
    ).rejects.toThrow(NotEnoughQCoins);
    expect((await t.today()).qcoins).toEqual({ balance: 120 });
  });

  it('DP-83: a set started yesterday can still be finished, so nothing is frozen yet', async () => {
    const view = await setup({
      today: '2026-11-10',
      finished: finishedOn(hsk4, days('2026-11-01', '2026-11-08')),
      started: [{ trackId: hsk4, day: '2026-11-09' }],
      wallet: walletWith(200),
    }).today();
    expect(view.frozen).toBeNull();
  });

  it('DP-78: pays for the distinct missed days of all frozen streaks (Q-61)', async () => {
    // Overall missed Mon only (HSK4 done Tue); TOEIC missed Mon + Tue; today Wed.
    const view = await setup({
      today: '2026-11-11',
      finished: [
        ...finishedOn(hsk4, [
          ...days('2026-10-30', '2026-11-08'),
          '2026-11-10',
        ]),
        ...finishedOn(toeic, days('2026-10-30', '2026-11-08')),
      ],
      wallet: walletWith(500),
    }).today();
    expect(view.frozen).toEqual({ streakDays: 10, missedDays: 2, price: 300 });
  });
});
