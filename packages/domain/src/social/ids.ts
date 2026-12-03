declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

/** Identity's user id (ADR-019); Social keeps its own type, contexts share no domain. */
export type UserId = Brand<string, 'UserId'>;

export const UserId = (value: string) => value as UserId;
