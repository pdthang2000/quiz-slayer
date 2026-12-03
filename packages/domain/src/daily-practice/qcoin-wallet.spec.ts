import {
  NotEnoughQCoins,
  NothingToUnfreeze,
  UnfreezePriceChanged,
} from './errors';
import type { FrozenStreak } from './freeze';
import { DailySessionId, TrackId, UserId } from './ids';
import { LocalDate } from './local-date';
import { QCOINS } from './qcoins';
import { QCoinWallet } from './qcoin-wallet';

const user = UserId('11111111-1111-4111-8111-111111111111');
const day = (value: string) => LocalDate.parse(value);
const session = (n: number) =>
  DailySessionId(`00000000-0000-4000-8000-00000000000${n}`);
const FRI = day('2026-11-06');
const SAT = day('2026-11-07');

/** A stored wallet, as the repository would load it. */
const walletWith = (balance: number) =>
  // eslint-disable-next-line no-restricted-syntax
  QCoinWallet.reconstitute({
    userId: user,
    balance,
    recentEntries: [],
    version: 3,
  });

describe('QCoinWallet: earning', () => {
  it('DP-81: X = 5, Y = 10 for now; I = 2 (DP-76); U = 150 (DP-77)', () => {
    expect(QCOINS).toEqual({
      CHECK_IN: 5,
      FIRST_SET: 10,
      EXTRA_SET: 2,
      UNFREEZE_PER_MONTH: 150,
    });
  });

  it('DP-80: the check-in earns X once a day', () => {
    const wallet = QCoinWallet.open(user);
    expect(wallet.checkIn(SAT)).toBe(5);
    expect(wallet.checkIn(SAT)).toBe(0); // opened again at 21:00
    expect(wallet.checkIn(SAT.addDays(1))).toBe(5);
    expect(wallet.balance).toBe(10);
  });

  it('DP-75, DP-76: the first finished set of the day earns Y, each further set I', () => {
    // Mon: HSK4 ✓ (first), TOEIC ✓, IELTS ✓ → X + Y + 2 × I = 19
    const wallet = QCoinWallet.open(user);
    wallet.checkIn(SAT);
    wallet.earnForFinishedSet(session(1), SAT);
    wallet.earnForFinishedSet(session(2), SAT);
    wallet.earnForFinishedSet(session(3), SAT);
    expect(wallet.balance).toBe(19);
    expect(wallet.newEntries.map((e) => e.reason)).toEqual([
      'check-in',
      'first-set',
      'extra-set',
      'extra-set',
    ]);
  });

  it('DP-75: the same finished set delivered twice earns once', () => {
    const wallet = QCoinWallet.open(user);
    expect(wallet.earnForFinishedSet(session(1), SAT)).toBe(10);
    expect(wallet.earnForFinishedSet(session(1), SAT)).toBe(0);
    expect(wallet.balance).toBe(10);
  });

  it("DP-85: a set finished late earns for its own day, so the next day's set still earns Y", () => {
    // Fri 22:30 start · Sat 09:15 finish → +10 for Friday · Sat 20:00 → +10 for Saturday
    const wallet = QCoinWallet.open(user);
    expect(wallet.earnForFinishedSet(session(1), FRI)).toBe(10);
    expect(wallet.earnForFinishedSet(session(2), SAT)).toBe(10);
  });

  it('DP-75: earlier lines of the day, loaded from storage, count too', () => {
    // eslint-disable-next-line no-restricted-syntax
    const wallet = QCoinWallet.reconstitute({
      userId: user,
      balance: 15,
      recentEntries: [
        { day: SAT.value, reason: 'check-in', amount: 5 },
        {
          day: SAT.value,
          reason: 'first-set',
          amount: 10,
          sessionId: session(1),
        },
      ],
      version: 2,
    });
    expect(wallet.checkIn(SAT)).toBe(0);
    expect(wallet.earnForFinishedSet(session(2), SAT)).toBe(2);
  });
});

describe('QCoinWallet: Unfreeze', () => {
  const hsk4 = TrackId('11111111-1111-4111-8111-111111111111');
  const frozen: FrozenStreak[] = [
    { scope: 'overall', length: 40, missedDays: ['2026-11-02', '2026-11-03'] },
    { scope: hsk4, length: 40, missedDays: ['2026-11-02', '2026-11-03'] },
  ];
  const WED = day('2026-11-04');

  it('DP-78, DP-84: one payment saves every frozen streak and records the saved days', () => {
    // 🔥40 (2 months), Mon + Tue missed → 600; 720 → 120
    const wallet = walletWith(720);
    wallet.unfreeze(WED, frozen, 600);
    expect(wallet.balance).toBe(120);
    expect(wallet.newEntries).toEqual([
      {
        day: WED.value,
        reason: 'unfreeze',
        amount: -600,
        unfrozen: [
          { scope: 'overall', day: '2026-11-02' },
          { scope: 'overall', day: '2026-11-03' },
          { scope: hsk4, day: '2026-11-02' },
          { scope: hsk4, day: '2026-11-03' },
        ],
      },
    ]);
  });

  it('DP-84: not enough QCoins → refused; the balance never goes below 0', () => {
    const wallet = walletWith(120);
    expect(() => wallet.unfreeze(WED, frozen, 600)).toThrow(NotEnoughQCoins);
    expect(wallet.balance).toBe(120);
  });

  it('DP-84: the price the user confirmed must still be the price', () => {
    expect(() => walletWith(720).unfreeze(WED, frozen, 300)).toThrow(
      UnfreezePriceChanged,
    );
  });

  it('DP-73: nothing frozen, nothing to pay', () => {
    expect(() => walletWith(720).unfreeze(WED, [], 0)).toThrow(
      NothingToUnfreeze,
    );
  });
});
