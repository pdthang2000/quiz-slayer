import {
  NotEnoughQCoins,
  NothingToUnfreeze,
  QCoinWalletChanged,
  UnfreezePriceChanged,
} from './errors';
import { type FrozenStreak, type StreakScope, unfreezePrice } from './freeze';
import type { DailySessionId, UserId } from './ids';
import type { LocalDate } from './local-date';
import { QCOINS } from './qcoins';

export type LedgerReason = 'check-in' | 'first-set' | 'extra-set' | 'unfreeze';

/** One line of the wallet's history (ADR-020). Unfreeze lines carry the days they saved. */
export type LedgerEntry = {
  readonly day: string;
  readonly reason: LedgerReason;
  readonly amount: number;
  readonly sessionId?: DailySessionId;
  readonly unfrozen?: readonly { scope: StreakScope; day: string }[];
};

export type QCoinWalletSnapshot = {
  userId: UserId;
  balance: number;
  /** At least the last 3 days' entries: enough for every once-a-day rule (ADR-020). */
  recentEntries: LedgerEntry[];
  version: number;
};

/**
 * A user's QCoins (DP-72..DP-85, ADR-020): the balance, never below 0, and the recent
 * ledger lines that the once-a-day rules need. Every change appends a line.
 */
export class QCoinWallet {
  private readonly added: LedgerEntry[] = [];

  private constructor(
    readonly userId: UserId,
    private _balance: number,
    private readonly recent: LedgerEntry[],
    readonly version: number,
  ) {}

  /** A user's first QCoin event creates the wallet, empty. */
  static open(userId: UserId): QCoinWallet {
    return new QCoinWallet(userId, 0, [], 0);
  }

  /** Rebuilds a stored wallet. Infrastructure mappers only. */
  static reconstitute(s: QCoinWalletSnapshot): QCoinWallet {
    return new QCoinWallet(
      s.userId,
      s.balance,
      [...s.recentEntries],
      s.version,
    );
  }

  get balance(): number {
    return this._balance;
  }

  /** Lines appended since the wallet was loaded; the repository stores them. */
  get newEntries(): readonly LedgerEntry[] {
    return this.added;
  }

  assertVersion(version: number): void {
    if (version !== this.version) throw new QCoinWalletChanged();
  }

  /** DP-80: the first app open of the day while signed in, once a day. Returns what it earned. */
  checkIn(today: LocalDate): number {
    if (this.has((e) => e.reason === 'check-in' && e.day === today.value))
      return 0;
    return this.append({
      day: today.value,
      reason: 'check-in',
      amount: QCOINS.CHECK_IN,
    });
  }

  /**
   * DP-75, DP-76, DP-85: a finished set earns Y if it is the first of its day, I otherwise.
   * The day is the session's day, even when it was finished the next day (DP-85).
   * The same session twice earns nothing (the outbox delivers at least once, ADR-014).
   */
  earnForFinishedSet(sessionId: DailySessionId, sessionDay: LocalDate): number {
    if (this.has((e) => e.sessionId === sessionId)) return 0;
    const first = !this.has(
      (e) => e.reason === 'first-set' && e.day === sessionDay.value,
    );
    return this.append({
      day: sessionDay.value,
      reason: first ? 'first-set' : 'extra-set',
      amount: first ? QCOINS.FIRST_SET : QCOINS.EXTRA_SET,
      sessionId,
    });
  }

  /**
   * DP-73, DP-77, DP-78, DP-84: pay once to save every frozen streak. The user confirmed
   * `expectedPrice` (W17); if the price changed meanwhile → UnfreezePriceChanged (W18).
   * Not enough QCoins → NotEnoughQCoins (the button is greyed out, W16).
   */
  unfreeze(
    today: LocalDate,
    frozen: readonly FrozenStreak[],
    expectedPrice: number,
  ): void {
    if (frozen.length === 0) throw new NothingToUnfreeze();
    const price = unfreezePrice(frozen);
    if (price !== expectedPrice) throw new UnfreezePriceChanged(price);
    if (this._balance < price) throw new NotEnoughQCoins(price, this._balance);
    this.append({
      day: today.value,
      reason: 'unfreeze',
      amount: -price,
      unfrozen: frozen.flatMap((f) =>
        f.missedDays.map((day) => ({ scope: f.scope, day })),
      ),
    });
  }

  private has(test: (entry: LedgerEntry) => boolean): boolean {
    return this.recent.some(test) || this.added.some(test);
  }

  private append(entry: LedgerEntry): number {
    this.added.push(entry);
    this._balance += entry.amount;
    return entry.amount;
  }
}
