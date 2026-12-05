import { randomUUID } from 'node:crypto';
import { EarnQCoinsForFinishedSet } from '@quizslayer/application/daily-practice/earn-qcoins-for-finished-set';
import { QCoinWalletChanged } from '@quizslayer/domain/daily-practice/errors';
import type { DailySessionFinished } from '@quizslayer/domain/daily-practice/events';
import {
  DailySessionId,
  TrackId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import { PrismaQCoinWalletRepository } from '../../src/daily-practice/infrastructure/prisma-qcoin-wallet.repository';
import { OutboxRelay } from '../../src/prisma/outbox-relay';
import { PrismaTransactionRunner } from '../../src/prisma/prisma-transaction-runner';
import { connectTestDb, resetQCoinDb } from './db';

const prisma = connectTestDb();
const wallets = new PrismaQCoinWalletRepository(prisma);
const transactions = new PrismaTransactionRunner(prisma);
const user = UserId(randomUUID());
const SAT = LocalDate.parse('2026-11-07');

const finished = (sessionId = randomUUID()): DailySessionFinished => ({
  type: 'DailySessionFinished',
  sessionId: DailySessionId(sessionId),
  userId: user,
  trackId: TrackId(randomUUID()),
  day: SAT.value,
});

/** A relay with the wallet handler, as the module registers it. */
function relayWith(handle: (e: DailySessionFinished) => Promise<void>) {
  const relay = new OutboxRelay(prisma);
  relay.deliverSoon = () => {};
  relay.register('DailySessionFinished', (e) =>
    handle(e as DailySessionFinished),
  );
  return relay;
}

const earn = new EarnQCoinsForFinishedSet(wallets, {
  hasAccount: () => Promise.resolve(true),
});

const commit = (relay: OutboxRelay, events: DailySessionFinished[]) =>
  transactions.run(() => relay.add(events));

const balance = async () =>
  (await prisma.db.qCoinWallet.findUnique({ where: { userId: user } }))
    ?.balance;

beforeEach(() => resetQCoinDb(prisma));
afterAll(() => prisma.onModuleDestroy());

describe('QCoins through the outbox (ADR-020, ADR-014)', () => {
  it('DP-75, DP-76: finished sets earn +10 then +2; balance and ledger stored together', async () => {
    const relay = relayWith((e) => earn.handle(e));
    await commit(relay, [finished(), finished()]);
    await relay.deliverPending();
    expect(await balance()).toBe(12);
    const lines = await prisma.db.qCoinLedgerEntry.findMany({
      where: { userId: user },
      orderBy: { amount: 'desc' },
    });
    expect(lines.map((l) => [l.reason, l.amount])).toEqual([
      ['first-set', 10],
      ['extra-set', 2],
    ]);
  });

  it('DP-75: a repeat delivery of the same event earns once', async () => {
    const relay = relayWith((e) => earn.handle(e));
    const event = finished();
    await commit(relay, [event]);
    await relay.deliverPending();
    await commit(relay, [event]); // delivered again, e.g. after a crash
    await relay.deliverPending();
    expect(await balance()).toBe(10);
  });

  it('DP-75: a failing handler commits nothing; the retry earns once', async () => {
    let fail = true;
    const relay = relayWith(async (e) => {
      await earn.handle(e);
      if (fail) throw new Error('boom');
    });
    await commit(relay, [finished()]);
    await relay.deliverPending();
    expect(await balance()).toBeUndefined();
    fail = false;
    await prisma.db.outboxEvent.updateMany({
      data: { nextAttemptAt: new Date(0) },
    });
    await relay.deliverPending();
    expect(await balance()).toBe(10);
  });

  it('DP-75: two first sets of one day stored at once → one is refused by the DB', async () => {
    const a = QCoinWallet.open(user);
    a.earnForFinishedSet(DailySessionId(randomUUID()), SAT);
    await transactions.run(() => wallets.add(a));
    // A stale copy of the wallet that missed the first line.
    const stale = await wallets.find(user, SAT.addDays(1));
    stale!.earnForFinishedSet(DailySessionId(randomUUID()), SAT);
    await expect(transactions.run(() => wallets.save(stale!))).rejects.toThrow(
      QCoinWalletChanged,
    );
    expect(await balance()).toBe(10);
  });

  it('DP-73: an Unfreeze stores the saved days per streak', async () => {
    const w = QCoinWallet.open(user);
    for (let i = 0; i < 40; i++)
      w.earnForFinishedSet(DailySessionId(randomUUID()), SAT.addDays(-i));
    await transactions.run(() => wallets.add(w));
    const loaded = await wallets.find(user, SAT.addDays(-2));
    loaded!.unfreeze(
      SAT,
      [{ scope: 'overall', length: 40, missedDays: ['2026-11-06'] }],
      300,
    );
    await transactions.run(() => wallets.save(loaded!));
    const days = await prisma.db.unfrozenDay.findMany({
      where: { userId: user },
    });
    expect(
      days.map((d) => [d.scope, d.day.toISOString().slice(0, 10)]),
    ).toEqual([['overall', '2026-11-06']]);
    expect(await balance()).toBe(400 - 300);
  });
});
