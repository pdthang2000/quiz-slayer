import type { Auth } from 'firebase-admin/auth';
import type {
  TokenVerifier,
  VerifiedToken,
} from '@quizslayer/application/identity/token-verifier';
import { ProviderUserId } from '@quizslayer/domain/identity/ids';

/**
 * ADR-019: checks a Firebase ID token (signature, expiry, project). Credentials come from
 * GOOGLE_APPLICATION_CREDENTIALS (the service-account key, kept outside git). Firebase is
 * only contacted on the first verify, so demo mode needs no credentials.
 *
 * firebase-admin is loaded on the first verify too: since v14 it pulls in `jose`, an
 * ES-module-only package that Node 24 loads but Jest cannot, and the tests use a fake
 * verifier (B-30).
 */
export class FirebaseTokenVerifier implements TokenVerifier {
  private auth?: Auth;

  async verify(token: string): Promise<VerifiedToken | null> {
    try {
      const decoded = await (await this.firebase()).verifyIdToken(token);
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

  private async firebase(): Promise<Auth> {
    if (!this.auth) {
      const { applicationDefault, getApps, initializeApp } =
        await import('firebase-admin/app');
      const { getAuth } = await import('firebase-admin/auth');
      this.auth = getAuth(
        getApps()[0] ?? initializeApp({ credential: applicationDefault() }),
      );
    }
    return this.auth;
  }
}

function isFirebaseAuthError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.startsWith('auth/');
}
