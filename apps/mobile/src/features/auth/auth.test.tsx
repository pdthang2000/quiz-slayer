import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ApiError } from '../../api/client';
import { authErrorKey } from '../../auth/auth-errors';
import { gateFor } from '../../auth/gate';
import { matchingEmails, RECENT_EMAILS_KEY, withRecentEmail } from '../../auth/recent-emails';
import { type AuthSession, AuthSessionProvider, type SessionUser } from '../../auth/session';
import { fakeApi, Providers } from '../../test/harness';
import {
  ChooseUsernameScreen,
  ForgotPasswordScreen,
  SignInScreen,
  SignUpScreen,
  StartErrorScreen,
  VerifyEmailScreen,
  WelcomeScreen,
} from './AuthScreens';

// The screens get a fake session; the real Firebase never loads in tests.
jest.mock('../../auth/firebase', () => ({ firebaseAuth: jest.fn() }));
jest.mock('firebase/auth', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
});
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const minh: SessionUser = { email: 'minh@gmail.com', emailVerified: true };

function fakeSession(over: Partial<AuthSession> = {}): AuthSession {
  return {
    user: minh,
    signIn: jest.fn(async () => {}),
    signUp: jest.fn(async () => {}),
    sendPasswordReset: jest.fn(async () => {}),
    resendVerification: jest.fn(async () => {}),
    checkVerified: jest.fn(async () => true),
    signOut: jest.fn(async () => {}),
    ...over,
  };
}

async function renderWith(ui: ReactNode, session: AuthSession) {
  return await render(
    <Providers>
      <AuthSessionProvider value={session}>{ui}</AuthSessionProvider>
    </Providers>,
  );
}

const firebaseError = (code: string) => Object.assign(new Error(code), { code });
const noMe = { error: null, isPending: true };

describe('gate', () => {
  it('ID-01: without an account the app shows only Sign in / Sign up', () => {
    expect(gateFor(null, noMe)).toBe('signedOut');
    expect(gateFor(undefined, noMe)).toBe('loading');
  });

  it('ID-04: an unverified email shows "Check your inbox", also when the API says so', () => {
    expect(gateFor({ ...minh, emailVerified: false }, noMe)).toBe('verifyEmail');
    const refused = new ApiError(403, 'EmailNotVerified', {});
    expect(gateFor(minh, { error: refused, isPending: false })).toBe('verifyEmail');
  });

  it('ID-03: a new, verified email with no username yet goes on to "Choose a username", no invite check', () => {
    const stranger = { email: 'random@mail.com', emailVerified: true };
    expect(gateFor(stranger, { data: { username: null, version: null }, error: null, isPending: false })).toBe(
      'chooseUsername',
    );
  });

  it('SOC-04: no username yet → "Choose a username" before the app opens', () => {
    expect(gateFor(minh, { data: { username: null, version: null }, error: null, isPending: false })).toBe(
      'chooseUsername',
    );
    expect(gateFor(minh, { data: { username: 'minh', version: 1 }, error: null, isPending: false })).toBe('ready');
  });

  it('no network at start → an error screen with Try again, not the app', () => {
    const offline = new ApiError(0, 'Network', {});
    expect(gateFor(minh, { error: offline, isPending: false })).toBe('startError');
  });
});

describe('Firebase errors → texts', () => {
  it('W5, W6, W25..W27: each Firebase code gets its confirmed text', () => {
    expect(authErrorKey(firebaseError('auth/invalid-credential'))).toBe('auth.errors.wrongCredentials');
    expect(authErrorKey(firebaseError('auth/too-many-requests'))).toBe('auth.errors.tooManyTries');
    expect(authErrorKey(firebaseError('auth/email-already-in-use'))).toBe('auth.errors.emailInUse');
    expect(authErrorKey(firebaseError('auth/weak-password'))).toBe('auth.errors.weakPassword');
    expect(authErrorKey(firebaseError('auth/invalid-email'))).toBe('auth.errors.invalidEmail');
    expect(authErrorKey(firebaseError('auth/something-new'))).toBe('errors.generic');
  });
});

describe('screens', () => {
  it('ID-01: the start screen offers only Sign in and Sign up', async () => {
    await renderWith(<WelcomeScreen />, fakeSession({ user: null }));
    expect(screen.getByText('Sign in')).toBeTruthy();
    expect(screen.getByText('Sign up')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('W5: a wrong email or password shows "Email or password is wrong."', async () => {
    const session = fakeSession({
      user: null,
      signIn: jest.fn(async () => {
        throw firebaseError('auth/invalid-credential');
      }),
    });
    await renderWith(<SignInScreen />, session);
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'minh@gmail.com');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'nope');
    await fireEvent.press(screen.getByTestId('sign-in-submit'));
    expect(await screen.findByText('Email or password is wrong.')).toBeTruthy();
    expect(session.signIn).toHaveBeenCalledWith('minh@gmail.com', 'nope');
  });

  it('ID-06: sign up asks for the password once, with a Show / Hide switch (W30)', async () => {
    const session = fakeSession({ user: null });
    await renderWith(<SignUpScreen />, session);
    expect(screen.getAllByTestId('auth-password')).toHaveLength(1);
    expect(screen.getByTestId('auth-password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByText('Show'));
    expect(screen.getByTestId('auth-password').props.secureTextEntry).toBe(false);
    expect(screen.getByText('Hide')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('auth-email'), ' lan@gmail.com ');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'secret1');
    await fireEvent.press(screen.getByTestId('sign-up-submit'));
    await waitFor(() => expect(session.signUp).toHaveBeenCalledWith(' lan@gmail.com ', 'secret1'));
  });

  it('W25: an email that already has an account says so', async () => {
    await renderWith(
      <SignUpScreen />,
      fakeSession({
        user: null,
        signUp: jest.fn(async () => {
          throw firebaseError('auth/email-already-in-use');
        }),
      }),
    );
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'minh@gmail.com');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'secret1');
    await fireEvent.press(screen.getByTestId('sign-up-submit'));
    expect(await screen.findByText('This email already has an account. Sign in instead.')).toBeTruthy();
  });

  it('W4, W28, W29: Forgot password sends the link and names the email', async () => {
    const session = fakeSession({ user: null });
    await renderWith(<ForgotPasswordScreen />, session);
    expect(screen.getByText('Reset password')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'minh@gmail.com');
    await fireEvent.press(screen.getByText('Send reset link'));
    expect(await screen.findByText('We sent a reset link to minh@gmail.com.')).toBeTruthy();
    expect(session.sendPasswordReset).toHaveBeenCalledWith('minh@gmail.com');
  });

  it('W33: after the reset link is sent, a Sign in button goes back to Sign in', async () => {
    const { router } = jest.requireMock('expo-router') as { router: { dismissTo: jest.Mock } };
    await renderWith(<ForgotPasswordScreen />, fakeSession({ user: null }));
    expect(screen.queryByTestId('reset-to-sign-in')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'minh@gmail.com');
    await fireEvent.press(screen.getByText('Send reset link'));
    await fireEvent.press(await screen.findByTestId('reset-to-sign-in'));
    expect(router.dismissTo).toHaveBeenCalledWith('/sign-in');
  });

  it('ID-04: "Check your inbox" names the email; "I\'ve verified" too early shows W9', async () => {
    const session = fakeSession({
      user: { email: 'minh@gmail.com', emailVerified: false },
      checkVerified: jest.fn(async () => false),
    });
    await renderWith(<VerifyEmailScreen />, session);
    expect(screen.getByText('Check your inbox: we sent a link to minh@gmail.com')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('verify-done'));
    expect(await screen.findByText('Not verified yet. Open the link in the email first.')).toBeTruthy();
  });

  it('ID-05: Resend shows no extra message, and Sign out is a way out of "Check your inbox"', async () => {
    const session = fakeSession({ user: { email: 'minh@gmial.com', emailVerified: false } });
    await renderWith(<VerifyEmailScreen />, session);
    await fireEvent.press(screen.getByTestId('verify-resend'));
    await waitFor(() => expect(session.resendVerification).toHaveBeenCalled());
    expect(screen.queryByTestId('auth-error')).toBeNull();
    await fireEvent.press(screen.getByTestId('sign-out'));
    await waitFor(() => expect(session.signOut).toHaveBeenCalled());
  });

  it('SOC-04: Choose a username sends the name; the server reason picks the W14 text', async () => {
    const { calls } = fakeApi([
      {
        method: 'POST',
        path: /^\/me\/username$/,
        reply: { status: 400, body: { error: 'InvalidUsername', message: 'x', reason: 'dots' } },
      },
    ]);
    await renderWith(<ChooseUsernameScreen />, fakeSession());
    expect(screen.getByText('Choose a username')).toBeTruthy();
    expect(screen.getByText('a–z, 0–9, . and _ · 3 to 30 characters')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('username-input'), ' .minh ');
    await fireEvent.press(screen.getByTestId('username-save'));
    expect(await screen.findByText('No dot at the start or end, and no two dots in a row')).toBeTruthy();
    expect(calls[0].body).toEqual({ username: '.minh' });
  });

  it('SOC-03: a taken username shows W13', async () => {
    fakeApi([
      {
        method: 'POST',
        path: /^\/me\/username$/,
        reply: { status: 409, body: { error: 'UsernameTaken', message: 'x' } },
      },
    ]);
    await renderWith(<ChooseUsernameScreen />, fakeSession());
    await fireEvent.changeText(screen.getByTestId('username-input'), 'lan.toeic');
    await fireEvent.press(screen.getByTestId('username-save'));
    expect(await screen.findByText('This username is taken.')).toBeTruthy();
  });

  it('W31: Sign in links to Sign up', async () => {
    const { router } = jest.requireMock('expo-router') as { router: { replace: jest.Mock } };
    await renderWith(<SignInScreen />, fakeSession({ user: null }));
    expect(screen.getByText(/No account\?/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('to-sign-up'));
    expect(router.replace).toHaveBeenLastCalledWith('/sign-up');
  });

  it('W32: Sign up links back to Sign in', async () => {
    const { router } = jest.requireMock('expo-router') as { router: { replace: jest.Mock } };
    await renderWith(<SignUpScreen />, fakeSession({ user: null }));
    expect(screen.getByText(/Have an account\?/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('to-sign-in'));
    expect(router.replace).toHaveBeenLastCalledWith('/sign-in');
  });

  it('ID-05: when the API refuses the sign-in at start, Try again and Sign out are offered', async () => {
    const session = fakeSession();
    const retry = jest.fn();
    await renderWith(<StartErrorScreen errorKey="errors.generic" onRetry={retry} />, session);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again'));
    expect(retry).toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Sign out'));
    await waitFor(() => expect(session.signOut).toHaveBeenCalled());
  });
});

describe('remembered emails (ID-07)', () => {
  const savedEmails = async () => JSON.parse((await AsyncStorage.getItem(RECENT_EMAILS_KEY)) ?? '[]');

  it('ID-07: newest first, at most 3; signing in again moves an email to the top', () => {
    let list = withRecentEmail([], 'a@x.com');
    list = withRecentEmail(list, 'b@x.com');
    list = withRecentEmail(list, 'c@x.com');
    list = withRecentEmail(list, ' A@x.com ');
    expect(list).toEqual(['a@x.com', 'c@x.com', 'b@x.com']);
    expect(withRecentEmail(list, 'd@x.com')).toEqual(['d@x.com', 'a@x.com', 'c@x.com']);
  });

  it('ID-07: typing narrows the list; a full saved email hides it', () => {
    const list = ['demonvng@gmail.com', 'billjackkie1807@gmail.com'];
    expect(matchingEmails(list, '')).toEqual(list);
    expect(matchingEmails(list, 'Bill')).toEqual(['billjackkie1807@gmail.com']);
    expect(matchingEmails(list, 'demonvng@gmail.com')).toEqual([]);
  });

  it('ID-07: Sign in lists the saved emails; tapping one fills the field', async () => {
    await AsyncStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(['demonvng@gmail.com', 'lan@gmail.com']));
    await renderWith(<SignInScreen />, fakeSession({ user: null }));
    await fireEvent.press(await screen.findByText('lan@gmail.com'));
    expect(screen.getByTestId('auth-email').props.value).toBe('lan@gmail.com');
    expect(screen.queryByText('demonvng@gmail.com')).toBeNull();
  });

  it('ID-07, W34: × removes an email from this phone', async () => {
    await AsyncStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(['demonvng@gmail.com', 'lan@gmail.com']));
    await renderWith(<SignInScreen />, fakeSession({ user: null }));
    await fireEvent.press(await screen.findByLabelText('Remove lan@gmail.com'));
    expect(screen.queryByText('lan@gmail.com')).toBeNull();
    await waitFor(async () => expect(await savedEmails()).toEqual(['demonvng@gmail.com']));
  });

  it('ID-07: an email is saved only after a successful sign-in', async () => {
    const failing = fakeSession({
      user: null,
      signIn: jest.fn(async () => {
        throw firebaseError('auth/invalid-credential');
      }),
    });
    await renderWith(<SignInScreen />, failing);
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'Minh@Gmail.com ');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'nope');
    await fireEvent.press(screen.getByTestId('sign-in-submit'));
    await screen.findByText('Email or password is wrong.');
    expect(await savedEmails()).toEqual([]);
  });

  it('ID-07: after a successful sign-in the email is saved, trimmed and lower case', async () => {
    await renderWith(<SignInScreen />, fakeSession({ user: null }));
    await fireEvent.changeText(screen.getByTestId('auth-email'), 'Minh@Gmail.com ');
    await fireEvent.changeText(screen.getByTestId('auth-password'), 'secret1');
    await fireEvent.press(screen.getByTestId('sign-in-submit'));
    await waitFor(async () => expect(await savedEmails()).toEqual(['minh@gmail.com']));
  });
});
