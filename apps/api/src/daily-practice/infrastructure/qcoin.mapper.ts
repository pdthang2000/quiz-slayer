import type {
  QCoinLedgerEntry as LedgerRow,
  QCoinWallet as WalletRow,
} from '@prisma/client';
import { DailySessionId, UserId } from '@quizslayer/domain/daily-practice/ids';
import {
  type LedgerEntry,
  type LedgerReason,
  QCoinWallet,
} from '@quizslayer/domain/daily-practice/qcoin-wallet';
import { toDbDate, toLocalDate } from './mappers';
import { LocalDate } from '@quizslayer/domain/daily-practice/local-date';

const REASONS: readonly LedgerReason[] = [
  'check-in',
  'first-set',
  'extra-set',
  'unfreeze',
];

function toReason(value: string): LedgerReason {
  const reason = REASONS.find((r) => r === value);
  if (!reason) throw new Error(`Unknown QCoin ledger reason: ${value}`);
  return reason;
}

/** Rows → wallet. Unfrozen days live in their own table; the rules don't need them here. */
export function toQCoinWallet(
  row: WalletRow,
  entries: readonly LedgerRow[],
): QCoinWallet {
  return QCoinWallet.reconstitute({
    userId: UserId(row.userId),
    balance: row.balance,
    version: row.version,
    recentEntries: entries.map((e): LedgerEntry => ({
      day: toLocalDate(e.day).value,
      reason: toReason(e.reason),
      amount: e.amount,
      ...(e.sessionId ? { sessionId: DailySessionId(e.sessionId) } : {}),
    })),
  });
}

export function toLedgerRow(
  id: string,
  userId: string,
  entry: LedgerEntry,
): Omit<LedgerRow, 'createdAt'> {
  return {
    id,
    userId,
    day: toDbDate(LocalDate.parse(entry.day)),
    reason: entry.reason,
    amount: entry.amount,
    sessionId: entry.sessionId ?? null,
  };
}

export function toUnfrozenDayRows(userId: string, entry: LedgerEntry) {
  return (entry.unfrozen ?? []).map((u) => ({
    userId,
    scope: u.scope,
    day: toDbDate(LocalDate.parse(u.day)),
  }));
}
