import { Email } from './email';
import { EmailNotVerified, InvalidEmail } from './errors';
import { ProviderUserId, UserId } from './ids';
import { User } from './user';

const NEW_ID = UserId('11111111-1111-4111-8111-111111111111');
const minh = Email.create('minh@gmail.com');

const signUp = (over: Partial<Parameters<typeof User.signUp>[0]> = {}) =>
  User.signUp({
    newId: NEW_ID,
    providerUserId: ProviderUserId('firebase-uid-minh'),
    email: minh,
    emailVerified: true,
    ...over,
  });

describe('User', () => {
  it('ID-03: any verified email becomes a new user with its own new id (sign-up is open)', () => {
    const stranger = signUp({ email: Email.create('random@mail.com') });
    expect(stranger.id).toBe(NEW_ID);
    expect(stranger.email.value).toBe('random@mail.com');
  });

  it('ID-04: an unverified email is refused at sign-up', () => {
    expect(() => signUp({ emailVerified: false })).toThrow(EmailNotVerified);
  });

  it('ID-04: an existing user with an unverified token is refused', () => {
    const user = signUp();
    expect(() => user.signIn(false)).toThrow(EmailNotVerified);
    expect(() => user.signIn(true)).not.toThrow();
  });
});

describe('Email', () => {
  it('compares emails without case or spaces', () => {
    expect(Email.create(' Minh@Gmail.COM ').equals(minh)).toBe(true);
  });

  it('rejects something that is not an email address', () => {
    expect(() => Email.create('minh')).toThrow(InvalidEmail);
  });
});
