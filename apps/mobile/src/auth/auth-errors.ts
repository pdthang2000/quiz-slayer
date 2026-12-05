/**
 * Firebase Auth error code → i18n key (identity.md texts). Firebase's own message is never shown.
 * Since email enumeration protection, a wrong email and a wrong password both come back as
 * auth/invalid-credential, so W5 names both.
 */
const KEYS: Record<string, string> = {
  'auth/invalid-credential': 'auth.errors.wrongCredentials', // W5
  'auth/wrong-password': 'auth.errors.wrongCredentials', // W5
  'auth/user-not-found': 'auth.errors.wrongCredentials', // W5
  'auth/invalid-login-credentials': 'auth.errors.wrongCredentials', // W5
  'auth/too-many-requests': 'auth.errors.tooManyTries', // W6
  'auth/email-already-in-use': 'auth.errors.emailInUse', // W25
  'auth/weak-password': 'auth.errors.weakPassword', // W26
  'auth/missing-password': 'auth.errors.weakPassword', // W26
  'auth/invalid-email': 'auth.errors.invalidEmail', // W27
  'auth/missing-email': 'auth.errors.invalidEmail', // W27
  'auth/network-request-failed': 'errors.Network',
};

export function authErrorKey(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return (typeof code === 'string' && KEYS[code]) || 'errors.generic';
}
