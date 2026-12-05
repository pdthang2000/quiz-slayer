import { Email } from '@quizslayer/domain/identity/email';
import {
  EmailNotVerified,
  UserExists,
} from '@quizslayer/domain/identity/errors';
import { ProviderUserId, UserId } from '@quizslayer/domain/identity/ids';
import { User } from '@quizslayer/domain/identity/user';
import { NotSignedIn } from './errors';
import { SignIn } from './sign-in';
import type { VerifiedToken } from './token-verifier';

const DEMO_ID = '00000000-0000-4000-8000-000000000001';

/** Tokens are "uid|email|verified"; anything else is a bad token. */
function setup({ race = false, users = [] as User[] } = {}) {
  let next = 0;
  const signIn = new SignIn(
    { run: (work) => work() },
    {
      verify: (token): Promise<VerifiedToken | null> => {
        const [uid, email, verified] = token.split('|');
        return Promise.resolve(
          email
            ? {
                providerUserId: ProviderUserId(uid),
                email,
                emailVerified: verified === 'yes',
              }
            : null,
        );
      },
    },
    {
      findByProviderUserId: (id) =>
        Promise.resolve(users.find((u) => u.providerUserId === id) ?? null),
      exists: (id) => Promise.resolve(users.some((u) => u.id === id)),
      add: (user) => {
        if (users.some((u) => u.providerUserId === user.providerUserId))
          return Promise.reject(new UserExists());
        users.push(user);
        if (race) {
          // Another request stored the same account first: this insert loses.
          race = false;
          return Promise.reject(new UserExists());
        }
        return Promise.resolve();
      },
    },
    {
      newId: () =>
        `00000000-0000-4000-8000-${String(++next).padStart(12, '9')}`,
    },
  );
  return { signIn, users };
}

describe('SignIn', () => {
  it('ID-01: no token, or a token the provider refuses, is not signed in', async () => {
    const { signIn } = setup();
    await expect(signIn.execute({ token: undefined })).rejects.toThrow(
      NotSignedIn,
    );
    await expect(signIn.execute({ token: 'garbage' })).rejects.toThrow(
      NotSignedIn,
    );
  });

  it('ID-03: the first sign-in of any verified email creates its user once', async () => {
    const { signIn, users } = setup();
    const first = await signIn.execute({
      token: 'uid-minh|Minh@gmail.com|yes',
    });
    const again = await signIn.execute({
      token: 'uid-minh|minh@gmail.com|yes',
    });
    expect(again).toBe(first);
    expect(users).toHaveLength(1);
  });

  it("ID-03: a stranger's verified email gets a new, empty account of its own", async () => {
    const { signIn, users } = setup();
    const id = await signIn.execute({ token: 'uid-x|random@mail.com|yes' });
    expect(id).not.toBe(DEMO_ID);
    expect(users.map((u) => u.email.value)).toEqual(['random@mail.com']);
  });

  it('ID-04: an unverified email is refused, before and after the account exists', async () => {
    const { signIn, users } = setup();
    await expect(
      signIn.execute({ token: 'uid-minh|minh@gmail.com|no' }),
    ).rejects.toThrow(EmailNotVerified);
    expect(users).toHaveLength(0);
    await signIn.execute({ token: 'uid-minh|minh@gmail.com|yes' });
    await expect(
      signIn.execute({ token: 'uid-minh|minh@gmail.com|no' }),
    ).rejects.toThrow(EmailNotVerified);
  });

  it("ID-02: Jackkie's account, linked to the demo user once (8e), keeps the demo user's id", async () => {
    const jackkie = User.signUp({
      newId: UserId(DEMO_ID),
      providerUserId: ProviderUserId('uid-j'),
      email: Email.create('jackkie@example.com'),
      emailVerified: true,
    });
    const { signIn, users } = setup({ users: [jackkie] });
    expect(
      await signIn.execute({ token: 'uid-j|jackkie@example.com|yes' }),
    ).toBe(DEMO_ID);
    expect(users).toHaveLength(1);
  });

  it('ID-03: two first requests at once end with one user and the same id', async () => {
    const { signIn, users } = setup({ race: true });
    const id = await signIn.execute({ token: 'uid-minh|minh@gmail.com|yes' });
    expect(users).toHaveLength(1);
    expect(id).toBe(users[0].id);
  });
});
