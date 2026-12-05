/**
 * Slice 8a, throw-away: proves Firebase Authentication works in Expo Go on the iPhone
 * (ADR-019) before slice 8d builds the real sign-in screens. Removed in 8d.
 * Checks: sign up + verification email, sign in, still signed in after an app restart,
 * sign out, reset-password email, and an ID token for the API.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from '../../auth/firebase';
import { spacing, useTheme } from '../../theme';

export default function FirebaseSpikeScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [log, setLog] = useState<string[]>([]);

  const note = (line: string) =>
    setLog((old) => [`${new Date().toLocaleTimeString()} ${line}`, ...old].slice(0, 30));

  useEffect(() => {
    if (!configured) return;
    // Fires once at start with the user kept in AsyncStorage: this is the restart check.
    return onAuthStateChanged(firebaseAuth(), (u) => {
      setUser(u);
      note(u ? `state: signed in ${u.email}` : 'state: signed out');
    });
  }, [configured]);

  const run = (label: string, action: () => Promise<string | void>) => async () => {
    try {
      const result = await action();
      note(`${label}: ok${result ? ` (${result})` : ''}`);
    } catch (e) {
      const code = (e as { code?: string }).code ?? String(e);
      note(`${label}: ${code}`);
    }
  };

  const actions: { key: string; onPress: () => void; needsUser?: boolean }[] = [
    {
      key: 'signUp',
      onPress: run('sign up', async () => {
        const cred = await createUserWithEmailAndPassword(firebaseAuth(), email.trim(), password);
        await sendEmailVerification(cred.user);
        return 'verification email sent';
      }),
    },
    {
      key: 'signIn',
      onPress: run('sign in', async () => {
        await signInWithEmailAndPassword(firebaseAuth(), email.trim(), password);
      }),
    },
    {
      key: 'checkVerified',
      needsUser: true,
      onPress: run('reload', async () => {
        const u = firebaseAuth().currentUser;
        if (!u) return 'no user';
        await reload(u);
        // A new token carries the email_verified claim the API checks (ID-04).
        await u.getIdToken(true);
        setUser(firebaseAuth().currentUser);
        return `emailVerified=${u.emailVerified}`;
      }),
    },
    {
      key: 'resend',
      needsUser: true,
      onPress: run('resend', async () => {
        const u = firebaseAuth().currentUser;
        if (!u) return 'no user';
        await sendEmailVerification(u);
      }),
    },
    {
      key: 'token',
      needsUser: true,
      onPress: run('token', async () => {
        const token = await firebaseAuth().currentUser?.getIdToken();
        return token ? `${token.slice(0, 12)}… length ${token.length}` : 'no user';
      }),
    },
    {
      key: 'reset',
      onPress: run('reset password', async () => {
        await sendPasswordResetEmail(firebaseAuth(), email.trim());
      }),
    },
    {
      key: 'signOut',
      needsUser: true,
      onPress: run('sign out', async () => {
        await signOut(firebaseAuth());
      }),
    },
  ];

  const field = [styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
    >
      {!configured ? (
        <Text style={{ color: colors.text }}>{t('spike.notConfigured')}</Text>
      ) : (
        <>
          <Text style={{ color: colors.text }} testID="spike-status">
            {user
              ? t('spike.signedIn', { email: user.email, verified: String(user.emailVerified) })
              : t('spike.signedOut')}
          </Text>
          <TextInput
            style={field}
            value={email}
            onChangeText={setEmail}
            placeholder={t('spike.email')}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
          />
          <TextInput
            style={field}
            value={password}
            onChangeText={setPassword}
            placeholder={t('spike.password')}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            textContentType="password"
          />
          <View style={styles.buttons}>
            {actions
              .filter((a) => !a.needsUser || user)
              .map((a) => (
                <Pressable
                  key={a.key}
                  onPress={a.onPress}
                  accessibilityRole="button"
                  style={[styles.button, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.buttonText, { color: colors.onPrimary }]}>{t(`spike.${a.key}`)}</Text>
                </Pressable>
              ))}
          </View>
          {log.map((line, i) => (
            <Text key={`${i}-${line}`} style={{ color: colors.textMuted, fontSize: 12 }}>
              {line}
            </Text>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: spacing.md,
    fontSize: 16,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  button: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 10 },
  buttonText: { fontWeight: '600' },
});
