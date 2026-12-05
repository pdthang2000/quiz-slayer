/**
 * ID-01, ID-05: after Sign out the app lands on Welcome, not on "Unmatched Route".
 * Same route shape as src/app/_layout.tsx: root auth screens + a (drawer) group, each behind
 * Stack.Protected. expo-router opens the first open screen when a guard closes.
 */
import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

/** Lets the test sign out the way Settings → Sign out does. */
const control = { signOut: () => {} };

function RootLayout() {
  const [signedIn, setSignedIn] = useState(true);
  useEffect(() => {
    control.signOut = () => setSignedIn(false);
  }, []);
  return (
    <Stack>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(drawer)" />
      </Stack.Protected>
    </Stack>
  );
}

it('ID-05: Sign out from Settings lands on Welcome', async () => {
  await renderRouter(
    {
      _layout: RootLayout,
      welcome: () => <Text>Welcome screen</Text>,
      'sign-in': () => <Text>Sign in screen</Text>,
      // The real group is a Drawer, which needs native views; the route shape is the same.
      '(drawer)/_layout': () => <Stack />,
      '(drawer)/index': () => <Text>Today screen</Text>,
      '(drawer)/settings': () => (
        <Pressable onPress={() => control.signOut()}>
          <Text>Settings screen</Text>
        </Pressable>
      ),
    },
    { initialUrl: '/settings' },
  );
  expect(screen.getByText('Settings screen')).toBeTruthy();
  await act(async () => control.signOut());
  expect(screen).toHavePathname('/welcome');
  expect(screen.getByText('Welcome screen')).toBeTruthy();
});
