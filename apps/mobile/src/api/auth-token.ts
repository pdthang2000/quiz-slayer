/**
 * Where the API client gets the signed-in user's Firebase ID token (ADR-019).
 * The auth session (src/auth/session.tsx) sets the provider; the client never imports Firebase,
 * so it stays easy to test. `forceRefresh` asks Firebase for a new token (after a 401).
 */
export type TokenProvider = (forceRefresh: boolean) => Promise<string | null>;

let provider: TokenProvider = async () => null;

export function setTokenProvider(next: TokenProvider | null): void {
  provider = next ?? (async () => null);
}

export function getToken(forceRefresh = false): Promise<string | null> {
  return provider(forceRefresh);
}
