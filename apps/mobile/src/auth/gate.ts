/**
 * Which part of the app the user may see (ID-01, ID-03, ID-04, SOC-04). The root layout turns
 * the gate into Stack.Protected groups; the API decides invited / verified / username.
 */
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { meApi, type Me } from '../api/me';
import type { SessionUser } from './session';

export type Gate =
  | 'loading'
  | 'signedOut' // ID-01: only Sign in / Sign up
  | 'verifyEmail' // ID-04: "Check your inbox"
  | 'notInvited' // ID-03: W7
  | 'chooseUsername' // SOC-04: W11, before the app opens
  | 'startError' // GET /me failed for another reason (e.g. no network)
  | 'ready';

export const meKey = ['me'] as const;

type MeState = { data?: Me; error: unknown; isPending: boolean };

export function gateFor(user: SessionUser | null | undefined, me: MeState): Gate {
  if (user === undefined) return 'loading';
  if (user === null) return 'signedOut';
  if (!user.emailVerified) return 'verifyEmail';
  if (me.error instanceof ApiError) {
    if (me.error.code === 'EmailNotInvited') return 'notInvited';
    if (me.error.code === 'EmailNotVerified') return 'verifyEmail';
  }
  if (me.error) return 'startError';
  if (me.isPending || !me.data) return 'loading';
  return me.data.username === null ? 'chooseUsername' : 'ready';
}

export function useGate(user: SessionUser | null | undefined): {
  gate: Gate;
  error: unknown;
  retry: () => void;
} {
  const verified = Boolean(user?.emailVerified);
  const me = useQuery({
    queryKey: [...meKey, user?.email ?? ''],
    queryFn: meApi.get,
    enabled: verified,
    retry: false,
    staleTime: Infinity,
  });
  return { gate: gateFor(user, me), error: me.error, retry: () => void me.refetch() };
}
