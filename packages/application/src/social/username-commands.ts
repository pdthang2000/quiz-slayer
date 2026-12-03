import { ProfileExists, UsernameTaken } from '@quizslayer/domain/social/errors';
import type { UserId } from '@quizslayer/domain/social/ids';
import { Profile } from '@quizslayer/domain/social/profile';
import type { ProfileRepository } from '@quizslayer/domain/social/repositories';
import { Username } from '@quizslayer/domain/social/username';
import type { Outbox } from '../shared/outbox';
import type { TransactionRunner } from '../shared/transaction-runner';
import { ProfileNotFound } from './errors';
import { type MyProfileView, toMyProfileView } from './views';

/** SOC-03, SOC-04: free if nobody else has it now (lower case). */
async function assertFree(
  profiles: ProfileRepository,
  username: Username,
  userId: UserId,
): Promise<void> {
  const holder = await profiles.findByUsername(username);
  if (holder && holder.userId !== userId)
    throw new UsernameTaken(username.value);
}

/** SOC-03, SOC-04: the first username, picked after the email is verified (ID-04). */
export class ChooseUsername {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly profiles: ProfileRepository,
    private readonly outbox: Outbox,
  ) {}

  execute(input: { userId: UserId; username: string }): Promise<MyProfileView> {
    const username = Username.create(input.username);
    return this.transactions.run(async () => {
      if (await this.profiles.findByUserId(input.userId))
        throw new ProfileExists();
      await assertFree(this.profiles, username, input.userId);
      const profile = Profile.choose(input.userId, username);
      await this.profiles.add(profile);
      await this.outbox.add(profile.pullEvents());
      return toMyProfileView(profile);
    });
  }
}

/** SOC-04: change any time; the old name is free again. CONFLICT-01 with the version. */
export class ChangeUsername {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly profiles: ProfileRepository,
    private readonly outbox: Outbox,
  ) {}

  execute(input: {
    userId: UserId;
    username: string;
    version: number;
  }): Promise<MyProfileView> {
    const username = Username.create(input.username);
    return this.transactions.run(async () => {
      const profile = await this.profiles.findByUserId(input.userId);
      if (!profile) throw new ProfileNotFound();
      profile.assertVersion(input.version);
      await assertFree(this.profiles, username, input.userId);
      profile.changeUsername(username);
      const events = profile.pullEvents();
      if (events.length === 0) return toMyProfileView(profile);
      await this.profiles.save(profile);
      await this.outbox.add(events);
      return { ...toMyProfileView(profile), version: profile.version + 1 };
    });
  }
}

/** SOC-04: the app asks for a username until one is chosen. */
export class GetMyProfile {
  constructor(private readonly profiles: ProfileRepository) {}

  async execute(input: { userId: UserId }): Promise<MyProfileView | null> {
    const profile = await this.profiles.findByUserId(input.userId);
    return profile ? toMyProfileView(profile) : null;
  }
}
