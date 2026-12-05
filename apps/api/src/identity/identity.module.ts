import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { HasAccount } from '@quizslayer/application/identity/has-account';
import { SignIn } from '@quizslayer/application/identity/sign-in';
import { useCase } from '../shared/use-case.provider';
import { ID_GENERATOR, TRANSACTION_RUNNER } from '../shared/shared.tokens';
import { AuthGuard } from './api/auth.guard';
import { IdentityErrorFilter } from './api/identity-error.filter';
import { FirebaseTokenVerifier } from './firebase-token-verifier';
import {
  AUTH_MODE,
  type AuthMode,
  INVITATION_REPOSITORY,
  TOKEN_VERIFIER,
  USER_REPOSITORY,
} from './identity.tokens';
import {
  PrismaInvitationRepository,
  PrismaUserRepository,
} from './infrastructure/prisma-identity.repositories';

function authMode(): AuthMode {
  const mode = process.env.AUTH_MODE ?? 'demo';
  if (mode !== 'demo' && mode !== 'firebase')
    throw new Error(`AUTH_MODE must be "demo" or "firebase", not "${mode}"`);
  return mode;
}

/** Identity (generic subdomain): sign-in through Firebase Authentication. ADR-019. */
@Module({
  providers: [
    { provide: AUTH_MODE, useFactory: authMode },
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: INVITATION_REPOSITORY, useClass: PrismaInvitationRepository },
    { provide: TOKEN_VERIFIER, useClass: FirebaseTokenVerifier },
    useCase(SignIn, [
      TRANSACTION_RUNNER,
      TOKEN_VERIFIER,
      USER_REPOSITORY,
      INVITATION_REPOSITORY,
      ID_GENERATOR,
    ]),
    useCase(HasAccount, [USER_REPOSITORY]),
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_FILTER, useClass: IdentityErrorFilter },
  ],
  exports: [HasAccount],
})
export class IdentityModule {}
