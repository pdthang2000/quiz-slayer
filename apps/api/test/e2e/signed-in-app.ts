import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import type {
  TokenVerifier,
  VerifiedToken,
} from '@quizslayer/application/identity/token-verifier';
import { ProviderUserId } from '@quizslayer/domain/identity/ids';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { AUTH_MODE, TOKEN_VERIFIER } from '../../src/identity/identity.tokens';
import { PrismaService } from '../../src/prisma/prisma.service';

/** Instead of Firebase: a token is "uid|email|verified". Anything else is refused. */
export const fakeVerifier: TokenVerifier = {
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

/** The real app in AUTH_MODE=firebase with the fake verifier, against the test database. */
export async function createSignedInTestApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AUTH_MODE)
    .useValue('firebase')
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(fakeVerifier)
    .compile();
  const app: INestApplication<App> = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  const prisma = app.get(PrismaService);
  return {
    app,
    prisma,
    http: () => request(app.getHttpServer()),
    /** ID-03: put these people on the invite list. */
    invite: (...names: string[]) =>
      prisma.db.invitation.createMany({
        data: names.map((name) => ({ email: `${name}@example.com` })),
      }),
    /** A verified, invited person's Authorization header, e.g. as('minh'). */
    as: (name: string) => `Bearer uid-${name}|${name}@example.com|yes`,
    close: () => app.close(),
  };
}
