import type { UserId } from './ids';
import type { Profile } from './profile';
import type { Username } from './username';

// Implemented in infrastructure/ (Prisma), bound with Nest DI tokens.

export interface ProfileRepository {
  findByUserId(userId: UserId): Promise<Profile | null>;
  /** SOC-03: who has this username now (lower case, so @Minh finds @minh). */
  findByUsername(username: Username): Promise<Profile | null>;
  /** SOC-04: a username taken meanwhile → UsernameTaken; a second profile → ProfileExists. */
  add(profile: Profile): Promise<void>;
  /** Bumps the version; a moved version → ProfileChanged, a taken username → UsernameTaken. */
  save(profile: Profile): Promise<void>;
}
