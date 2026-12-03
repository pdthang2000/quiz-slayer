import type { Email } from './email';
import type { UserId } from './ids';

/**
 * ID-03: one email on Jackkie's invite list. Jackkie adds them in the database (a table, so
 * friends' addresses never go into git); the app only reads them.
 * ID-02: Jackkie's own invitation carries the demo user's id, so his account takes over the
 * data that exists today.
 */
export type Invitation = {
  readonly email: Email;
  readonly presetUserId: UserId | null;
};
