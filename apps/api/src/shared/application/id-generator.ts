/**
 * New unique ids (UUID v4) for new aggregates and their parts. A port, so the shared core has no
 * Node dependency: the API uses node:crypto, the offline app expo-crypto (ADR-015).
 */
export interface IdGenerator {
  newId(): string;
}

export const ID_GENERATOR = Symbol('IdGenerator');
