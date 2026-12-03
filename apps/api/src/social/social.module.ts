import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  ChangeUsername,
  ChooseUsername,
  GetMyProfile,
} from '@quizslayer/application/social/username-commands';
import { useCase } from '../shared/use-case.provider';
import { OUTBOX, TRANSACTION_RUNNER } from '../shared/shared.tokens';
import { MyProfileController } from './api/profile.controller';
import { SocialErrorFilter } from './api/social-error.filter';
import { PrismaProfileRepository } from './infrastructure/prisma-social.repositories';
import { PROFILE_REPOSITORY } from './social.tokens';

/** Social: usernames, follows, feed and profiles. ADR-021. */
@Module({
  controllers: [MyProfileController],
  providers: [
    { provide: PROFILE_REPOSITORY, useClass: PrismaProfileRepository },
    { provide: APP_FILTER, useClass: SocialErrorFilter },
    useCase(GetMyProfile, [PROFILE_REPOSITORY]),
    useCase(ChooseUsername, [TRANSACTION_RUNNER, PROFILE_REPOSITORY, OUTBOX]),
    useCase(ChangeUsername, [TRANSACTION_RUNNER, PROFILE_REPOSITORY, OUTBOX]),
  ],
})
export class SocialModule {}
