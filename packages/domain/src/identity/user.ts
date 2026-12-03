import type { Email } from './email';
import { EmailNotInvited, EmailNotVerified } from './errors';
import type { Invitation } from './invitation';
import type { ProviderUserId, UserId } from './ids';

export type UserSnapshot = {
  id: UserId;
  providerUserId: ProviderUserId;
  email: Email;
};

/**
 * An account (ADR-019): our own id, linked to the sign-in provider's account. The provider
 * keeps the password; we keep who may come in (ID-01..ID-04).
 */
export class User {
  private constructor(
    readonly id: UserId,
    readonly providerUserId: ProviderUserId,
    readonly email: Email,
  ) {}

  /**
   * The first sign-in of a provider account.
   * ID-04: the email must be verified first. ID-03: it must be on the invite list.
   * ID-02: an invitation with a preset id (Jackkie's) takes over that id and its data.
   *   minh@gmail.com, verified, invited          → a new user with `newId`
   *   jackkie@…, verified, invited with demo id   → the demo user's id
   *   random@mail.com, verified, not invited      → EmailNotInvited
   *   minh@gmail.com, not verified                → EmailNotVerified
   */
  static signUp(input: {
    newId: UserId;
    providerUserId: ProviderUserId;
    email: Email;
    emailVerified: boolean;
    invitation: Invitation | null;
  }): User {
    if (!input.emailVerified) throw new EmailNotVerified(input.email.value);
    if (!input.invitation || !input.invitation.email.equals(input.email))
      throw new EmailNotInvited(input.email.value);
    return new User(
      input.invitation.presetUserId ?? input.newId,
      input.providerUserId,
      input.email,
    );
  }

  /** Rebuilds a stored user. Infrastructure mappers only. */
  static reconstitute(s: UserSnapshot): User {
    return new User(s.id, s.providerUserId, s.email);
  }

  /** ID-04, on every request: a token whose email is not verified opens nothing. */
  signIn(emailVerified: boolean): void {
    if (!emailVerified) throw new EmailNotVerified(this.email.value);
  }
}
