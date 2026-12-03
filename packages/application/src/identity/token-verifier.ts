import type { ProviderUserId } from '@quizslayer/domain/identity/ids';

/** What a checked sign-in token says (ADR-019). */
export type VerifiedToken = {
  providerUserId: ProviderUserId;
  email: string;
  emailVerified: boolean;
};

/**
 * Checks a sign-in token (signature, expiry, project) with the provider. A port: the API
 * uses Firebase Admin, tests a fake. Resolves null for a missing, bad or expired token.
 */
export interface TokenVerifier {
  verify(token: string): Promise<VerifiedToken | null>;
}
