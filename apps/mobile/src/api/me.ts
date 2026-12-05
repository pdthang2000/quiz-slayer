import { request } from './client';

/** GET /me (SOC-04): `username: null` → the app asks "Choose a username" (W11) first. */
export type Me = { username: string | null; version: number | null };

export const meApi = {
  get: () => request<Me>('GET', '/me'),
  /** SOC-03, SOC-04: the first username. The server lowercases and checks it. */
  chooseUsername: (username: string) => request<unknown>('POST', '/me/username', { body: { username } }),
};
