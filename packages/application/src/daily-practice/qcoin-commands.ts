import { QCoinWalletChanged } from '@quizslayer/domain/daily-practice/errors';
import type { TrackId, UserId } from '@quizslayer/domain/daily-practice/ids';
import {
  checkTimeZone,
  LocalDate,
} from '@quizslayer/domain/daily-practice/local-date';
import { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import type { QCoinWalletRepository } from '@quizslayer/domain/daily-practice/repositories';
import type { Clock } from '../shared/clock';
import type { TransactionRunner } from '../shared/transaction-runner';
import type { AccountCheck } from './account-check';
import type { DailyPracticeQueries } from './daily-practice-queries';
import { RECENT_DAYS } from './earn-qcoins-for-finished-set';
import { UserStreakDays } from './streak-days';

export type CheckInResult = { earned: number; balance: number };

/** Stores a wallet: the first QCoin of a user creates it (ADR-020). */
async function store(
  wallets: QCoinWalletRepository,
  wallet: QCoinWallet,
  existed: boolean,
): Promise<void> {
  if (existed) await wallets.save(wallet);
  else await wallets.add(wallet);
}

/** Today in the phone's timezone (DP-05) and the oldest ledger day the rules need. */
function todayOf(clock: Clock, timeZone: string | undefined) {
  const today = LocalDate.of(clock.now(), checkTimeZone(timeZone));
  return { today, since: today.addDays(-(RECENT_DAYS - 1)) };
}

/**
 * DP-80: the first app open of the day while signed in earns X; a repeat that day earns 0,
 * not an error (the app may call twice). DP-79: no account, no QCoins.
 *   Dec 3 07:00 → { earned: 5, balance: 5 } · Dec 3 21:00 → { earned: 0, balance: 5 }
 * Two first opens at the same moment: the later one reloads once and earns 0.
 */
export class CheckIn {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly wallets: QCoinWalletRepository,
    private readonly accounts: AccountCheck,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    userId: UserId;
    timeZone: string | undefined;
  }): Promise<CheckInResult> {
    const { today, since } = todayOf(this.clock, input.timeZone);
    if (!(await this.accounts.hasAccount(input.userId)))
      return { earned: 0, balance: 0 };
    try {
      return await this.once(input.userId, today, since);
    } catch (error) {
      if (!(error instanceof QCoinWalletChanged)) throw error;
      return this.once(input.userId, today, since);
    }
  }

  private once(
    userId: UserId,
    today: LocalDate,
    since: LocalDate,
  ): Promise<CheckInResult> {
    return this.transactions.run(async () => {
      const existing = await this.wallets.find(userId, since);
      const wallet = existing ?? QCoinWallet.open(userId);
      const earned = wallet.checkIn(today);
      if (earned > 0) await store(this.wallets, wallet, existing !== null);
      return { earned, balance: wallet.balance };
    });
  }
}

/**
 * DP-73, DP-77, DP-78, DP-82..DP-84: pay once to save every streak frozen today, for the
 * price the user confirmed (W17). The wallet is the only aggregate that changes: it stores
 * the payment and the unfrozen days per streak (ADR-020).
 *   errors: NothingToUnfreeze (nothing frozen, also without an account, DP-79),
 *   UnfreezePriceChanged (W18), NotEnoughQCoins (W16), QCoinWalletChanged (retry).
 */
export class Unfreeze {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly wallets: QCoinWalletRepository,
    private readonly queries: DailyPracticeQueries,
    private readonly accounts: AccountCheck,
    private readonly clock: Clock,
  ) {}

  async execute(input: {
    userId: UserId;
    timeZone: string | undefined;
    expectedPrice: number;
  }): Promise<void> {
    const { today, since } = todayOf(this.clock, input.timeZone);
    const hasAccount = await this.accounts.hasAccount(input.userId);
    await this.transactions.run(async () => {
      const frozen = hasAccount
        ? await frozenStreaksOf(this.queries, input.userId, today)
        : [];
      const existing = await this.wallets.find(input.userId, since);
      const wallet = existing ?? QCoinWallet.open(input.userId);
      wallet.unfreeze(today, frozen, input.expectedPrice);
      await store(this.wallets, wallet, existing !== null);
    });
  }
}

/** DP-78: every streak of the user frozen today: overall and each active track. */
export async function frozenStreaksOf(
  queries: DailyPracticeQueries,
  userId: UserId,
  today: LocalDate,
) {
  const [days, tracks] = await Promise.all([
    UserStreakDays.load(queries, userId),
    queries.listActiveTracks(userId),
  ]);
  return days.frozen(
    tracks.map((t): TrackId => t.id),
    today,
  );
}
