import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import type {
  TokenVerifier,
  VerifiedToken,
} from '@quizslayer/application/identity/token-verifier';
import { ProviderUserId } from '@quizslayer/domain/identity/ids';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { AUTH_MODE, TOKEN_VERIFIER } from '../src/identity/identity.tokens';
import { PrismaService } from '../src/prisma/prisma.service';
import { DEMO_USER_ID } from '../src/shared/api/current-user.decorator';
import { resetDb, resetIdentityDb } from './int/db';

/** Instead of Firebase: a token is "uid|email|verified". Anything else is refused. */
const fakeVerifier: TokenVerifier = {
  verify(token: string): Promise<VerifiedToken | null> {
    const [uid, email, verified] = token.split('|');
    return Promise.resolve(
      email
        ? {
            providerUserId: ProviderUserId(uid),
            email,
            emailVerified: verified === 'yes',
          }
        : null,
    );
  },
};

const bearer = (uid: string, email: string, verified = 'yes') =>
  `Bearer ${uid}|${email}|${verified}`;

describe('Sign-in with AUTH_MODE=firebase (e2e, fake verifier)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AUTH_MODE)
      .useValue('firebase')
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(fakeVerifier)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDb(prisma);
    await resetIdentityDb(prisma);
    await prisma.db.invitation.createMany({
      data: [
        { email: 'minh@gmail.com' },
        { email: 'jackkie@example.com', presetUserId: DEMO_USER_ID },
      ],
    });
  });

  afterAll(() => app.close());

  it('ID-01: without a token nothing opens, except the health check', async () => {
    const res = await http().get('/cards').expect(401);
    expect(res.body).toMatchObject({ error: 'NotSignedIn' });
    await http()
      .get('/cards')
      .set('Authorization', 'Bearer garbage')
      .expect(401);
    await http().get('/health').expect(200);
  });

  it('ID-03: an email that is not invited is refused and nothing is stored for it', async () => {
    const res = await http()
      .get('/cards')
      .set('Authorization', bearer('uid-x', 'random@mail.com'))
      .expect(403);
    expect(res.body).toMatchObject({ error: 'EmailNotInvited' });
    expect(await prisma.db.appUser.count()).toBe(0);
  });

  it('ID-04: an invited email that is not verified yet is refused', async () => {
    const res = await http()
      .get('/cards')
      .set('Authorization', bearer('uid-minh', 'minh@gmail.com', 'no'))
      .expect(403);
    expect(res.body).toMatchObject({ error: 'EmailNotVerified' });
  });

  it("ID-02: Jackkie's account owns the demo user's data; a friend starts with an empty app", async () => {
    await http()
      .post('/cards')
      .set('Authorization', bearer('uid-j', 'Jackkie@Example.com'))
      .send({ front: 'Dog', back: 'a mammal', tags: [] })
      .expect(201);
    const card = await prisma.db.card.findFirstOrThrow();
    expect(card.userId).toBe(DEMO_USER_ID);

    const minh = await http()
      .get('/cards')
      .set('Authorization', bearer('uid-minh', 'minh@gmail.com'))
      .expect(200);
    expect((minh.body as { items: unknown[] }).items).toEqual([]);
    expect(await prisma.db.appUser.count()).toBe(2);
  });
});
