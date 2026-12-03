import { Email } from './email';
import { EmailNotInvited, EmailNotVerified, InvalidEmail } from './errors';
import { ProviderUserId, UserId } from './ids';
import { User } from './user';

const NEW_ID = UserId('11111111-1111-4111-8111-111111111111');
const DEMO_ID = UserId('00000000-0000-4000-8000-000000000001');
const minh = Email.create('minh@gmail.com');

const signUp = (over: Partial<Parameters<typeof User.signUp>[0]> = {}) =>
  User.signUp({
    newId: NEW_ID,
    providerUserId: ProviderUserId('firebase-uid-minh'),
    email: minh,
    emailVerified: true,
    invitation: { email: minh, presetUserId: null },
    ...over,
  });

describe('User', () => {
  it('ID-03: an invited, verified email becomes a new user', () => {
    const user = signUp();
    expect(user.id).toBe(NEW_ID);
    expect(user.email.value).toBe('minh@gmail.com');
  });

  it('ID-03: an email that is not on the invite list is refused', () => {
    expect(() => signUp({ invitation: null })).toThrow(EmailNotInvited);
  });

  it("ID-03: another email's invitation does not let this one in", () => {
    expect(() =>
      signUp({
        invitation: {
          email: Email.create('lan@gmail.com'),
          presetUserId: null,
        },
      }),
    ).toThrow(EmailNotInvited);
  });

  it('ID-04: an unverified email is refused at sign-up, even when invited', () => {
    expect(() => signUp({ emailVerified: false })).toThrow(EmailNotVerified);
  });

  it('ID-04: an existing user with an unverified token is refused', () => {
    const user = signUp();
    expect(() => user.signIn(false)).toThrow(EmailNotVerified);
    expect(() => user.signIn(true)).not.toThrow();
  });

  it("ID-02: Jackkie's invitation carries the demo user's id, so his account keeps today's data", () => {
    const jackkie = Email.create('jackkie@example.com');
    const user = signUp({
      email: jackkie,
      invitation: { email: jackkie, presetUserId: DEMO_ID },
    });
    expect(user.id).toBe(DEMO_ID);
  });
});

describe('Email', () => {
  it('ID-03: compares invite list emails without case or spaces', () => {
    expect(Email.create(' Minh@Gmail.COM ').equals(minh)).toBe(true);
  });

  it('rejects something that is not an email address', () => {
    expect(() => Email.create('minh')).toThrow(InvalidEmail);
  });
});
