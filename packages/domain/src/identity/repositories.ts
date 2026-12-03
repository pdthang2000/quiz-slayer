import type { Email } from './email';
import type { ProviderUserId } from './ids';
import type { Invitation } from './invitation';
import type { User } from './user';

// Implemented in infrastructure/ (Prisma), bound with Nest DI tokens.

export interface UserRepository {
  findByProviderUserId(id: ProviderUserId): Promise<User | null>;
  /** Two first requests at once for the same account: the later one fails (UserExists). */
  add(user: User): Promise<void>;
}

export interface InvitationRepository {
  /** ID-03: the invitation for this email, if it is on the list. */
  findByEmail(email: Email): Promise<Invitation | null>;
}
