import { createSignedInTestApp } from './e2e/signed-in-app';
import { ifMatch } from './e2e/test-app';
import { resetIdentityDb, resetSocialDb } from './int/db';

describe('Username (e2e, SOC-03, SOC-04)', () => {
  let t: Awaited<ReturnType<typeof createSignedInTestApp>>;

  beforeAll(async () => {
    t = await createSignedInTestApp();
  });
  beforeEach(async () => {
    await resetIdentityDb(t.prisma);
    await resetSocialDb(t.prisma);
    await t.invite('minh', 'lan');
  });
  afterAll(() => t.close());

  const choose = (who: string, username: string) =>
    t
      .http()
      .post('/me/username')
      .set('Authorization', t.as(who))
      .send({ username });

  it('SOC-04: no username yet → the app asks for one first', async () => {
    const res = await t
      .http()
      .get('/me')
      .set('Authorization', t.as('minh'))
      .expect(200);
    expect(res.body).toEqual({ username: null, version: null });
  });

  it('SOC-03: a chosen username is stored lower case and shown on /me', async () => {
    const res = await choose('minh', 'Minh_HSK').expect(201);
    expect(res.body).toEqual({ username: 'minh_hsk', version: 0 });
    const me = await t
      .http()
      .get('/me')
      .set('Authorization', t.as('minh'))
      .expect(200);
    expect(me.body).toEqual({ username: 'minh_hsk', version: 0 });
  });

  it('SOC-04: a username is unique, whatever the case (W13)', async () => {
    await choose('minh', 'minh_hsk').expect(201);
    const res = await choose('lan', 'MINH_HSK').expect(409);
    expect(res.body).toMatchObject({ error: 'UsernameTaken' });
  });

  it('SOC-04: characters, length and dots are checked, with a reason for W14', async () => {
    expect((await choose('minh', 'minh hsk').expect(400)).body).toMatchObject({
      error: 'InvalidUsername',
      reason: 'characters',
    });
    expect((await choose('minh', 'ab').expect(400)).body).toMatchObject({
      reason: 'length',
    });
    expect((await choose('minh', 'min..h').expect(400)).body).toMatchObject({
      reason: 'dots',
    });
  });

  it('SOC-04: changing the username frees the old one for someone else', async () => {
    await choose('minh', 'minh_hsk').expect(201);
    const res = await t
      .http()
      .patch('/me/username')
      .set('Authorization', t.as('minh'))
      .set('If-Match', ifMatch(0))
      .send({ username: 'minh.toeic' })
      .expect(200);
    expect(res.body).toEqual({ username: 'minh.toeic', version: 1 });
    await choose('lan', 'minh_hsk').expect(201);
  });

  it('SOC-04: a change from an outdated screen is refused', async () => {
    await choose('minh', 'minh_hsk').expect(201);
    const res = await t
      .http()
      .patch('/me/username')
      .set('Authorization', t.as('minh'))
      .set('If-Match', ifMatch(5))
      .send({ username: 'minh.toeic' })
      .expect(409);
    expect(res.body).toMatchObject({ error: 'ProfileChanged' });
  });

  it('SOC-04: the first username is chosen once; after that it is changed', async () => {
    await choose('minh', 'minh_hsk').expect(201);
    expect((await choose('minh', 'minh2').expect(409)).body).toMatchObject({
      error: 'ProfileExists',
    });
  });
});
