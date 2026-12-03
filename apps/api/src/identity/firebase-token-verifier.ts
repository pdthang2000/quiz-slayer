import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { type Auth, getAuth } from 'firebase-admin/auth';
import type {
  TokenVerifier,
  VerifiedToken,
} from '@quizslayer/application/identity/token-verifier';
import { ProviderUserId } from '@quizslayer/domain/identity/ids';

/**
 * ADR-019: checks a Firebase ID token (signature, expiry, project). Credentials come from
 * GOOGLE_APPLICATION_CREDENTIALS (the service-account key, kept outside git). Firebase is
 * only contacted on the first verify, so demo mode needs no credentials.
 */
export class FirebaseTokenVerifier implements TokenVerifier {
  private auth?: Auth;

  async verify(token: string): Promise<VerifiedToken | null> {
    try {
      const decoded = await this.firebase().verifyIdToken(token);
      if (!decoded.email) return null; // an account without email: not ours (ADR-019)
      return {
        providerUserId: ProviderUserId(decoded.uid),
        email: decoded.email,
        emailVerified: decoded.email_verified === true,
      };
    } catch (error) {
      // A bad, expired or foreign token is "not signed in"; a setup problem is a bug.
      if (isFirebaseAuthError(error)) return null;
      throw error;
    }
  }

  private firebase(): Auth {
    this.auth ??= getAuth(
      getApps()[0] ?? initializeApp({ credential: applicationDefault() }),
    );
    return this.auth;
  }
}

function isFirebaseAuthError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.startsWith('auth/');
}
