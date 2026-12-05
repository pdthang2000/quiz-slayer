import type { Email } from './email';
import { EmailNotVerified } from './errors';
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
   * ID-03: sign-up is open, so any verified email gets its own new, empty account.
   * ID-04: the email must be verified first.
   *   random@mail.com, verified      → a new user with `newId`
   *   minh@gmail.com, not verified   → EmailNotVerified
   */
  static signUp(input: {
    newId: UserId;
    providerUserId: ProviderUserId;
    email: Email;
    emailVerified: boolean;
  }): User {
    if (!input.emailVerified) throw new EmailNotVerified(input.email.value);
    return new User(input.newId, input.providerUserId, input.email);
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
