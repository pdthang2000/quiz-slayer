/** Building blocks shared by the sign-in screens (slice 8d). Layout only, no rules. */
import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { spacing, useTheme } from '../../theme';

export function AuthScreen({ children, testID }: { children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.screen}
        testID={testID}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <Text style={[styles.title, { color: colors.text }]}>{children}</Text>;
}

export function Body({ children, testID }: { children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Text style={[styles.body, { color: colors.text }]} testID={testID}>
      {children}
    </Text>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.textMuted, fontSize: 13 }}>{children}</Text>;
}

/** An error under a form; `role="alert"` so VoiceOver reads it out. */
export function ErrorText({ message }: { message: string | null }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <Text role="alert" style={{ color: colors.danger, fontSize: 14 }} testID="auth-error">
      {message}
    </Text>
  );
}

/** A text field; `hideLabel` when the screen title already names it (VoiceOver still reads it). */
export function Field(props: TextInputProps & { label: string; hideLabel?: boolean }) {
  const { colors } = useTheme();
  const { label, hideLabel, style, ...input } = props;
  return (
    <View style={{ gap: spacing.xs }}>
      {hideLabel ? null : <Text style={{ color: colors.textMuted, fontSize: 13 }}>{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        autoCorrect={false}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
          style,
        ]}
        {...input}
      />
    </View>
  );
}

export function EmailField(props: { value: string; onChangeText: (v: string) => void }) {
  const { t } = useTranslation();
  return (
    <Field
      label={t('auth.email')}
      autoCapitalize="none"
      keyboardType="email-address"
      textContentType="username"
      autoComplete="email"
      testID="auth-email"
      {...props}
    />
  );
}

/** ID-06, W30: one password field with a Show / Hide switch. */
export function PasswordField(props: {
  value: string;
  onChangeText: (v: string) => void;
  isNew?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t('auth.password')}</Text>
      <View
        style={[
          styles.input,
          styles.passwordRow,
          { borderColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <TextInput
          accessibilityLabel={t('auth.password')}
          value={props.value}
          onChangeText={props.onChangeText}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType={props.isNew ? 'newPassword' : 'password'}
          autoComplete={props.isNew ? 'new-password' : 'current-password'}
          style={[styles.passwordInput, { color: colors.text }]}
          testID="auth-password"
        />
        <Pressable
          onPress={() => setVisible((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          hitSlop={12}
          testID="auth-password-eye"
        >
          <Text style={{ color: colors.primary, fontSize: 15, fontWeight: '600' }}>
            {visible ? t('auth.hide') : t('auth.show')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** ID-07: saved emails under the email field; tap one to fill it in, × removes it (W34). */
export function RecentEmails({
  emails,
  onPick,
  onRemove,
}: {
  emails: string[];
  onPick: (email: string) => void;
  onRemove: (email: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (emails.length === 0) return null;
  return (
    <View style={[styles.recentList, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      {emails.map((email, i) => (
        <View
          key={email}
          style={[
            styles.recentRow,
            i > 0 && { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
          ]}
        >
          <Pressable
            onPress={() => onPick(email)}
            accessibilityRole="button"
            style={{ flex: 1, paddingVertical: spacing.md }}
            testID={`recent-email-${i}`}
          >
            <Text style={{ color: colors.text, fontSize: 16 }} numberOfLines={1}>
              {email}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onRemove(email)}
            accessibilityRole="button"
            accessibilityLabel={t('auth.removeEmail', { email })}
            hitSlop={12}
            testID={`recent-email-remove-${i}`}
          >
            <Text style={{ color: colors.textMuted, fontSize: 18 }}>×</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

/** W31, W32: "No account? Sign up" — a question and a link. */
export function SwitchLink({
  question,
  link,
  onPress,
  testID,
}: {
  question: string;
  link: string;
  onPress: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.switchRow}>
      <Text style={{ color: colors.textMuted, fontSize: 15 }}>{question} </Text>
      <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8} testID={testID}>
        <Text style={{ color: colors.primary, fontSize: 15, fontWeight: '600' }}>{link}</Text>
      </Pressable>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  busy = false,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'link';
  busy?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const off = disabled || busy;
  const box =
    kind === 'primary'
      ? { backgroundColor: colors.primary }
      : kind === 'secondary'
        ? { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }
        : null;
  const textColor = kind === 'primary' ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      testID={testID}
      style={({ pressed }) => [
        kind === 'link' ? styles.link : styles.button,
        box,
        { opacity: off ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.lg, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  passwordInput: { flex: 1, fontSize: 16, padding: 0 },
  button: {
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  link: { alignItems: 'center', paddingVertical: spacing.sm },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  recentList: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: spacing.md },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
