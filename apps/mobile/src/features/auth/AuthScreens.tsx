/**
 * Slice 8d: the screens shown before the app opens (identity.md ID-01..ID-06, social.md SOC-04).
 * Firebase decides passwords and emails, the API decides verified / username;
 * these screens only show the answers with the confirmed texts (W1..W14, W25..W29).
 */
import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessageKey } from '../../api/errors';
import { meApi } from '../../api/me';
import { authErrorKey } from '../../auth/auth-errors';
import { meKey } from '../../auth/gate';
import { matchingEmails, useRecentEmails } from '../../auth/recent-emails';
import { useAuth } from '../../auth/session';
import { spacing } from '../../theme';
import {
  AuthScreen,
  Body,
  Button,
  EmailField,
  ErrorText,
  Field,
  Hint,
  PasswordField,
  RecentEmails,
  SwitchLink,
  Title,
} from './AuthUi';

/** Runs an account action; keeps its error as an i18n key for the form. */
function useAction() {
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setErrorKey(null);
    try {
      await action();
    } catch (e) {
      setErrorKey(authErrorKey(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, errorKey, setErrorKey, run };
}

/** ID-01, W1: without an account only Sign in and Sign up. */
export function WelcomeScreen() {
  const { t } = useTranslation();
  return (
    <AuthScreen testID="welcome">
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.sm }}>
        <Title>{t('auth.appName')}</Title>
      </View>
      <View style={{ gap: spacing.md }}>
        <Button label={t('auth.signIn')} onPress={() => router.push('/sign-in')} testID="welcome-sign-in" />
        <Button
          label={t('auth.signUp')}
          kind="secondary"
          onPress={() => router.push('/sign-up')}
          testID="welcome-sign-up"
        />
      </View>
    </AuthScreen>
  );
}

/** W1..W3, W5, W6, W31, ID-07. Success needs no navigation: the gate opens the next screen. */
export function SignInScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const recent = useRecentEmails();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, errorKey, run } = useAction();
  return (
    <AuthScreen>
      <EmailField value={email} onChangeText={setEmail} />
      <RecentEmails emails={matchingEmails(recent.emails, email)} onPick={setEmail} onRemove={recent.forget} />
      <PasswordField value={password} onChangeText={setPassword} />
      <ErrorText message={errorKey && t(errorKey)} />
      <Button
        label={t('auth.signIn')}
        busy={busy}
        disabled={!email.trim() || !password}
        onPress={() =>
          run(async () => {
            await auth.signIn(email, password);
            recent.remember(email); // ID-07: only after a successful sign-in
          })
        }
        testID="sign-in-submit"
      />
      <Button
        label={t('auth.forgotPassword')}
        kind="link"
        onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
        testID="sign-in-forgot"
      />
      <SwitchLink
        question={t('auth.noAccount')}
        link={t('auth.signUp')}
        onPress={() => router.replace('/sign-up')}
        testID="to-sign-up"
      />
    </AuthScreen>
  );
}

/** ID-04, ID-06, W25..W27, W32: one password field; the verification email goes out at once. */
export function SignUpScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, errorKey, run } = useAction();
  return (
    <AuthScreen>
      <EmailField value={email} onChangeText={setEmail} />
      <PasswordField value={password} onChangeText={setPassword} isNew />
      <ErrorText message={errorKey && t(errorKey)} />
      <Button
        label={t('auth.signUp')}
        busy={busy}
        disabled={!email.trim() || !password}
        onPress={() => run(() => auth.signUp(email, password))}
        testID="sign-up-submit"
      />
      <SwitchLink
        question={t('auth.haveAccount')}
        link={t('auth.signIn')}
        onPress={() => router.replace('/sign-in')}
        testID="to-sign-in"
      />
    </AuthScreen>
  );
}

/** W28, W29, then W4 with a way back to Sign in (W33). */
export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { busy, errorKey, run } = useAction();
  return (
    <AuthScreen>
      <Title>{t('auth.resetTitle')}</Title>
      <EmailField value={email} onChangeText={setEmail} />
      <ErrorText message={errorKey && t(errorKey)} />
      {sentTo ? <Body testID="reset-sent">{t('auth.resetSent', { email: sentTo })}</Body> : null}
      <Button
        label={t('auth.sendResetLink')}
        busy={busy}
        disabled={!email.trim()}
        onPress={() =>
          run(async () => {
            setSentTo(null);
            await auth.sendPasswordReset(email);
            setSentTo(email.trim());
          })
        }
        testID="reset-submit"
      />
      {/* W33: back to the Sign in screen under it, or a new one if it is not there. */}
      {sentTo ? (
        <Button
          label={t('auth.signIn')}
          kind="secondary"
          onPress={() => router.dismissTo('/sign-in')}
          testID="reset-to-sign-in"
        />
      ) : null}
    </AuthScreen>
  );
}

/** ID-04, ID-05: W8 until the link is clicked; W9 when "I've verified" is tapped too early. */
export function VerifyEmailScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const queryClient = useQueryClient();
  const { busy, errorKey, setErrorKey, run } = useAction();
  const email = auth.user?.email ?? '';
  return (
    <AuthScreen testID="verify-email">
      <Body testID="verify-text">{t('auth.checkInbox', { email })}</Body>
      <ErrorText message={errorKey && t(errorKey)} />
      <Button
        label={t('auth.verified')}
        busy={busy}
        onPress={() =>
          run(async () => {
            const verified = await auth.checkVerified();
            if (!verified) setErrorKey('auth.errors.notVerifiedYet');
            // The API may have refused an older token (EmailNotVerified): ask it again.
            else await queryClient.invalidateQueries({ queryKey: meKey });
          })
        }
        testID="verify-done"
      />
      {/* ID-05: after Resend, W8's text is the only message. */}
      <Button
        label={t('auth.resend')}
        kind="secondary"
        disabled={busy}
        onPress={() => run(() => auth.resendVerification())}
        testID="verify-resend"
      />
      <Button label={t('auth.signOut')} kind="link" onPress={() => run(() => auth.signOut())} testID="sign-out" />
    </AuthScreen>
  );
}

/** GET /me failed (e.g. no network, or the API refused the token): Try again, and ID-05 Sign out. */
export function StartErrorScreen({ errorKey, onRetry }: { errorKey: string; onRetry: () => void }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const { run } = useAction();
  return (
    <AuthScreen testID="start-error">
      <Body>{t(errorKey)}</Body>
      <Button label={t('common.retry')} onPress={onRetry} testID="start-retry" />
      <Button label={t('auth.signOut')} kind="link" onPress={() => run(() => auth.signOut())} testID="sign-out" />
    </AuthScreen>
  );
}

/** SOC-04, W11..W14: the server checks the name; its reason picks the W14 text. */
export function ChooseUsernameScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState('');
  const choose = useMutation({
    mutationFn: () => meApi.chooseUsername(username.trim()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKey }),
  });
  const message = choose.error ? t(errorMessageKey(choose.error)) : null;
  return (
    <AuthScreen testID="choose-username">
      <Title>{t('auth.chooseUsername')}</Title>
      <Field
        label={t('auth.chooseUsername')}
        hideLabel
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        textContentType="nickname"
        testID="username-input"
      />
      <Hint>{t('auth.usernameHint')}</Hint>
      <ErrorText message={message} />
      <Button
        label={t('common.save')}
        busy={choose.isPending}
        disabled={!username.trim()}
        onPress={() => choose.mutate()}
        testID="username-save"
      />
    </AuthScreen>
  );
}
