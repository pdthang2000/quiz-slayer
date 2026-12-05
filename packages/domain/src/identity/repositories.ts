import type { ProviderUserId, UserId } from './ids';
import type { User } from './user';

// Implemented in infrastructure/ (Prisma), bound with Nest DI tokens.

export interface UserRepository {
  findByProviderUserId(id: ProviderUserId): Promise<User | null>;
  /** DP-79: does this user id belong to a real account? */
  exists(id: UserId): Promise<boolean>;
  /** Two first requests at once for the same account: the later one fails (UserExists). */
  add(user: User): Promise<void>;
}
