import { randomUUID } from 'node:crypto';
import type { TodayView } from '@quizslayer/application/daily-practice/queries';
import { createSignedInTestApp } from './e2e/signed-in-app';
import { resetIdentityDb, resetPracticeDb, resetQCoinDb } from './int/db';

/** A day relative to today in UTC, e.g. day(-1) = yesterday. */
const day = (offset: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

describe('QCoins API (e2e, DP-79, DP-80, DP-84, ADR-020)', () => {
  let t: Awaited<ReturnType<typeof createSignedInTestApp>>;

  beforeAll(async () => {
    t = await createSignedInTestApp();
  });
  beforeEach(async () => {
    await resetIdentityDb(t.prisma);
    await resetPracticeDb(t.prisma);
    await resetQCoinDb(t.prisma);
  });
  afterAll(() => t.close());

  const asMinh = () => t.as('minh');
  const checkIn = () =>
    t
      .http()
      .post('/qcoins/check-in')
      .set('Authorization', asMinh())
      .set('X-Time-Zone', 'UTC');
  const today = async () =>
    (
      await t
        .http()
        .get('/practice/today')
        .set('Authorization', asMinh())
        .set('X-Time-Zone', 'UTC')
        .expect(200)
    ).body as TodayView;
  const unfreeze = (expectedPrice: number) =>
    t
      .http()
      .post('/practice/unfreeze')
      .set('Authorization', asMinh())
      .set('X-Time-Zone', 'UTC')
      .send({ expectedPrice });

  /** Minh's account, an HSK4 track finished on days -9..-2, yesterday missed, and a balance. */
  async function minhMissedYesterday(balance: number) {
    await today(); // the first request creates Minh's account (ID-03)
    const user = await t.prisma.db.appUser.findFirstOrThrow();
    const trackId = randomUUID();
    await t.prisma.db.track.create({
      data: {
        id: trackId,
        userId: user.id,
        tagName: 'hsk4',
        kinds: ['single'],
        dailySize: 10,
        state: 'Active',
      },
    });
    for (let offset = -9; offset <= -2; offset++)
      await t.prisma.db.dailySession.create({
        data: {
          id: randomUUID(),
          userId: user.id,
          trackId,
          day: new Date(`${day(offset)}T00:00:00Z`),
          timeZone: 'UTC',
          startedAt: new Date(`${day(offset)}T08:00:00Z`),
          tagName: 'hsk4',
          dailySize: 10,
          quizIds: [],
          quizzes: [],
          answers: [],
          savedAsCard: [],
          finishedAt: new Date(`${day(offset)}T08:30:00Z`),
        },
      });
    await t.prisma.db.qCoinWallet.create({
      data: { userId: user.id, balance },
    });
  }

  it('DP-80: the first check-in of the day earns 5, a repeat earns 0', async () => {
    expect((await checkIn().expect(200)).body).toEqual({
      earned: 5,
      balance: 5,
    });
    expect((await checkIn().expect(200)).body).toEqual({
      earned: 0,
      balance: 5,
    });
    expect((await today()).qcoins).toEqual({ balance: 5 });
  });

  it('DP-84: Today shows the frozen streak and its price; Unfreeze pays and the streak continues', async () => {
    await minhMissedYesterday(200);
    const before = await today();
    expect(before.overallFrozenStreak).toBe(8);
    expect(before.frozen).toEqual({ streakDays: 8, missedDays: 1, price: 150 });

    const after = (await unfreeze(150).expect(200)).body as TodayView;
    expect(after.qcoins).toEqual({ balance: 50 });
    expect(after.frozen).toBeNull();
    expect(after.overallStreak).toBe(9);
    expect(after.tracks[0].streak).toBe(9);

    // DP-84: History shows the paid day as 🧊; DP-69: it counts in Best.
    const best = await t
      .http()
      .get(`/practice/tracks/${after.tracks[0].id}/best-streak`)
      .set('Authorization', asMinh())
      .expect(200);
    expect(best.body).toEqual({ bestStreak: 9, unfrozenDays: [day(-1)] });
  });

  it('DP-84, W18: a changed price → 409 UnfreezePriceChanged, nothing paid', async () => {
    await minhMissedYesterday(200);
    const res = await unfreeze(300).expect(409);
    expect(res.body).toMatchObject({ error: 'UnfreezePriceChanged' });
    expect((await today()).qcoins).toEqual({ balance: 200 });
  });

  it('DP-84, W16: not enough QCoins → 422 NotEnoughQCoins', async () => {
    await minhMissedYesterday(120);
    const res = await unfreeze(150).expect(422);
    expect(res.body).toMatchObject({ error: 'NotEnoughQCoins' });
  });

  it('DP-84: nothing frozen → 409 NothingToUnfreeze', async () => {
    await today();
    const res = await unfreeze(150).expect(409);
    expect(res.body).toMatchObject({ error: 'NothingToUnfreeze' });
  });
});
