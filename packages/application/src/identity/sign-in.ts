import { Email } from '@quizslayer/domain/identity/email';
import { UserExists } from '@quizslayer/domain/identity/errors';
import { UserId } from '@quizslayer/domain/identity/ids';
import type {
  InvitationRepository,
  UserRepository,
} from '@quizslayer/domain/identity/repositories';
import { User } from '@quizslayer/domain/identity/user';
import type { IdGenerator } from '../shared/id-generator';
import type { TransactionRunner } from '../shared/transaction-runner';
import { NotSignedIn } from './errors';
import type { TokenVerifier, VerifiedToken } from './token-verifier';

/**
 * Who is calling (ADR-019), on every API request: checks the token, then returns our own
 * user id. The first request of an account creates the user (ID-02, ID-03, ID-04).
 *   no or bad token            → NotSignedIn (ID-01)
 *   known account, verified    → its user id
 *   known account, unverified  → EmailNotVerified (ID-04)
 *   new account                → User.signUp: invite list and verification checked
 */
export class SignIn {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly verifier: TokenVerifier,
    private readonly users: UserRepository,
    private readonly invitations: InvitationRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: { token: string | undefined }): Promise<UserId> {
    const verified = input.token
      ? await this.verifier.verify(input.token)
      : null;
    if (!verified) throw new NotSignedIn();
    const known = await this.users.findByProviderUserId(
      verified.providerUserId,
    );
    if (known) {
      known.signIn(verified.emailVerified);
      return known.id;
    }
    try {
      return await this.signUp(verified);
    } catch (error) {
      // The app's first screens send a few requests at once; one of them created the user.
      if (!(error instanceof UserExists)) throw error;
      const user = await this.users.findByProviderUserId(
        verified.providerUserId,
      );
      if (!user) throw error;
      user.signIn(verified.emailVerified);
      return user.id;
    }
  }

  private signUp(verified: VerifiedToken): Promise<UserId> {
    return this.transactions.run(async () => {
      const email = Email.create(verified.email);
      const user = User.signUp({
        newId: UserId(this.ids.newId()),
        providerUserId: verified.providerUserId,
        email,
        emailVerified: verified.emailVerified,
        invitation: await this.invitations.findByEmail(email),
      });
      await this.users.add(user);
      return user.id;
    });
  }
}
