/**
 * The signed-in Firebase user and the account actions the screens call (ADR-019, ID-01..ID-06).
 * Screens use `useAuth()` and never import Firebase, so tests give them a fake session.
 */
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { useQueryClient } from '@tanstack/react-query';
import { setTokenProvider } from '../api/auth-token';
import { firebaseAuth } from './firebase';

export type SessionUser = { email: string; emailVerified: boolean };

export type AuthSession = {
  /** undefined while Firebase reads the saved sign-in at start; null when signed out. */
  user: SessionUser | null | undefined;
  signIn(email: string, password: string): Promise<void>;
  /** ID-04: creates the login and sends the verification email. */
  signUp(email: string, password: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  resendVerification(): Promise<void>;
  /** ID-04, W9: reloads the user; true when the email is verified now. */
  checkVerified(): Promise<boolean>;
  signOut(): Promise<void>;
};

const AuthContext = createContext<AuthSession | null>(null);

export function useAuth(): AuthSession {
  const session = useContext(AuthContext);
  if (!session) throw new Error('useAuth() outside <AuthProvider>');
  return session;
}

/** For tests: a screen with a fake session. */
export const AuthSessionProvider = AuthContext.Provider;

function toSessionUser(u: { email: string | null; emailVerified: boolean } | null) {
  return u ? { email: u.email ?? '', emailVerified: u.emailVerified } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    const auth = firebaseAuth();
    // getIdToken() returns the cached token and refreshes it when it is about to expire.
    setTokenProvider(async (force) => (auth.currentUser ? auth.currentUser.getIdToken(force) : null));
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(toSessionUser(u)));
    return () => {
      unsubscribe();
      setTokenProvider(null);
    };
  }, []);

  const session = useMemo<AuthSession>(() => {
    const auth = firebaseAuth();
    return {
      user,
      async signIn(email, password) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      },
      async signUp(email, password) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
      },
      async sendPasswordReset(email) {
        await sendPasswordResetEmail(auth, email.trim());
      },
      async resendVerification() {
        if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      },
      async checkVerified() {
        const current = auth.currentUser;
        if (!current) return false;
        await reload(current);
        if (!current.emailVerified) return false;
        // The API reads email_verified from the token, so get one issued after the click.
        await current.getIdToken(true);
        setUser(toSessionUser(current));
        return true;
      },
      async signOut() {
        await firebaseSignOut(auth);
        // The next account must never see this one's cached cards.
        queryClient.clear();
      },
    };
  }, [user, queryClient]);

  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>;
}
