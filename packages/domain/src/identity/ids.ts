declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

/** Our own user id: every context stores it. It never changes, whatever the sign-in provider (ADR-019). */
export type UserId = Brand<string, 'UserId'>;
/** The sign-in provider's id for the account (Firebase's uid). Only Identity knows it. */
export type ProviderUserId = Brand<string, 'ProviderUserId'>;

export const UserId = (value: string) => value as UserId;
export const ProviderUserId = (value: string) => value as ProviderUserId;
