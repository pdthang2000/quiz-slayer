import type { Profile as ProfileRow } from '@prisma/client';
import { UserId } from '@quizslayer/domain/social/ids';
import { Profile } from '@quizslayer/domain/social/profile';
import { Username } from '@quizslayer/domain/social/username';

export const toProfile = (row: ProfileRow): Profile =>
  Profile.reconstitute({
    userId: UserId(row.userId),
    username: Username.create(row.username),
    activitySeenAt: row.activitySeenAt,
    version: row.version,
  });

export const toProfileData = (profile: Profile) => ({
  username: profile.username.value,
  activitySeenAt: profile.activitySeenAt,
});
