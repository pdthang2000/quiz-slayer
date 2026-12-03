/** Nest DI tokens for the Identity ports (ADR-019). */
export const USER_REPOSITORY = Symbol('UserRepository');
export const INVITATION_REPOSITORY = Symbol('InvitationRepository');
export const TOKEN_VERIFIER = Symbol('TokenVerifier');
/**
 * `demo` (default): every request is the demo user, as before Phase 8 (Q-09).
 * `firebase`: every request needs a Firebase token (ID-01). Switched in slice 8e.
 */
export const AUTH_MODE = Symbol('AuthMode');
export type AuthMode = 'demo' | 'firebase';
