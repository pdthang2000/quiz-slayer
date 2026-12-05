import '../i18n';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, Platform, View } from 'react-native';
// expo-router ships its own React Navigation; its ThemeProvider is the one its
// navigators (drawer, headers) read. The one from @react-navigation/native is not.
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../api/errors';
import { useGate } from '../auth/gate';
import { AuthProvider, useAuth } from '../auth/session';
import { ToastProvider } from '../components/Toast';
import { StartErrorScreen } from '../features/auth/AuthScreens';
import { useTheme } from '../theme';
import { AppearanceProvider } from '../theme/appearance';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 0 },
    mutations: { retry: 0 },
  },
});

/** TanStack Query refetches when the app comes back to the foreground. */
function useAppStateFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (status) =>
      focusManager.setFocused(status === 'active'),
    );
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  useAppStateFocus();
  const { scheme, colors } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppearanceProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={navTheme}>
            <AuthProvider>
              <ToastProvider>
                <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
                <AppStack />
              </ToastProvider>
            </AuthProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </AppearanceProvider>
    </GestureHandlerRootView>
  );
}

/**
 * ID-01, ID-03, ID-04, SOC-04: each group of screens is open only in its gate state; expo-router
 * moves to the first open screen when the state changes (sign in, verify, sign out).
 */
function AppStack() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const auth = useAuth();
  const { gate, retry, error } = useGate(auth.user);
  if (gate === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (gate === 'startError') {
    return <StartErrorScreen errorKey={errorMessageKey(error)} onRetry={retry} />;
  }
  // Back buttons show only the arrow, never a route name such as "(drawer)".
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={gate === 'signedOut'}>
        {/* welcome is first: expo-router opens the first open screen after sign-out. */}
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ title: t('auth.signIn') }} />
        <Stack.Screen name="sign-up" options={{ title: t('auth.signUp') }} />
        <Stack.Screen name="forgot-password" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'verifyEmail'}>
        <Stack.Screen name="verify-email" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'notInvited'}>
        <Stack.Screen name="not-invited" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'chooseUsername'}>
        <Stack.Screen name="choose-username" options={{ title: '' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'ready'}>
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen
          name="card/edit"
          options={{ presentation: 'modal', title: t('cards.edit') }}
        />
        <Stack.Screen name="card/tags" options={{ title: t('tags.ofCard.title') }} />
        <Stack.Screen name="tag/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="tag/[id]/add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="practice/[id]" options={{ title: '' }} />
        <Stack.Screen
          name="practice/save-card"
          options={{ presentation: 'modal', title: t('practice.saveAsCard') }}
        />
        <Stack.Screen
          name="practice/history/[trackId]"
          options={{ title: t('practice.history') }}
        />
        <Stack.Screen name="tracks/index" options={{ title: t('tracks.title') }} />
        <Stack.Screen name="tracks/add" options={{ title: t('tracks.addTitle') }} />
        <Stack.Screen name="tracks/[id]" options={{ title: '' }} />
        <Stack.Screen
          name="study"
          options={{ presentation: 'fullScreenModal', headerShown: false }}
        />
      </Stack.Protected>
    </Stack>
  );
}
