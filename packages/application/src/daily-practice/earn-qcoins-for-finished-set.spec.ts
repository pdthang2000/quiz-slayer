import type { DailySessionFinished } from '@quizslayer/domain/daily-practice/events';
import {
  DailySessionId,
  TrackId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import type { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import type { QCoinWalletRepository } from '@quizslayer/domain/daily-practice/repositories';
import { EarnQCoinsForFinishedSet } from './earn-qcoins-for-finished-set';

const jackkie = UserId('11111111-1111-4111-8111-111111111111');
const demo = UserId('00000000-0000-4000-8000-000000000001');
const track = TrackId('22222222-2222-4222-8222-222222222222');

const finished = (n: number, userId = jackkie): DailySessionFinished => ({
  type: 'DailySessionFinished',
  sessionId: DailySessionId(`33333333-3333-4333-8333-33333333333${n}`),
  userId,
  trackId: track,
  day: '2026-11-07',
});

function setup() {
  const stored = new Map<string, QCoinWallet>();
  const wallets: QCoinWalletRepository = {
    find: (userId) => Promise.resolve(stored.get(userId) ?? null),
    add: (w) => Promise.resolve(void stored.set(w.userId, w)),
    save: (w) => Promise.resolve(void stored.set(w.userId, w)),
  };
  const earn = new EarnQCoinsForFinishedSet(wallets, {
    hasAccount: (id) => Promise.resolve(id === jackkie),
  });
  return { earn, balance: (id = jackkie) => stored.get(id)?.balance };
}

describe('EarnQCoinsForFinishedSet', () => {
  it('DP-75, DP-76: first set of the day +10, each further set +2', async () => {
    const { earn, balance } = setup();
    await earn.handle(finished(1));
    await earn.handle(finished(2));
    expect(balance()).toBe(12);
  });

  it('DP-75: the same event delivered twice earns once', async () => {
    const { earn, balance } = setup();
    await earn.handle(finished(1));
    await earn.handle(finished(1));
    expect(balance()).toBe(10);
  });

  it('DP-79: no login, no QCoins: the demo user gets no wallet', async () => {
    const { earn, balance } = setup();
    await earn.handle(finished(1, demo));
    expect(balance(demo)).toBeUndefined();
  });
});
