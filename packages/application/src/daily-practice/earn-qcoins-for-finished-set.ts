import type { DailySessionFinished } from '@quizslayer/domain/daily-practice/events';
import { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import type { QCoinWalletRepository } from '@quizslayer/domain/daily-practice/repositories';
import type { AccountCheck } from './account-check';

/** ADR-020: the ledger days the once-a-day rules can still touch. */
export const RECENT_DAYS = 3;

/**
 * DP-75, DP-76, DP-85: the wallet reacts to DailySessionFinished, delivered by the outbox
 * after the last answer commits. Runs in the relay's transaction. Idempotent: the same
 * session earns once (ADR-014 delivers at least once). DP-79: only users with an account.
 */
export class EarnQCoinsForFinishedSet {
  constructor(
    private readonly wallets: QCoinWalletRepository,
    private readonly accounts: AccountCheck,
  ) {}

  async handle(event: DailySessionFinished): Promise<void> {
    if (!(await this.accounts.hasAccount(event.userId))) return;
    const day = LocalDate.parse(event.day);
    const existing = await this.wallets.find(
      event.userId,
      day.addDays(-(RECENT_DAYS - 1)),
    );
    const wallet = existing ?? QCoinWallet.open(event.userId);
    if (wallet.earnForFinishedSet(event.sessionId, day) === 0) return;
    if (existing) await this.wallets.save(wallet);
    else await this.wallets.add(wallet);
  }
}
