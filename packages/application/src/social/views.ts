import type { Profile } from '@quizslayer/domain/social/profile';

/** The signed-in user's own profile (SOC-04). */
export type MyProfileView = { username: string; version: number };

export const toMyProfileView = (profile: Profile): MyProfileView => ({
  username: profile.username.value,
  version: profile.version,
});
