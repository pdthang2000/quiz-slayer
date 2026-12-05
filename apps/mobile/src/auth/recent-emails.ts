/**
 * ID-07: the emails that signed in on this phone, for the Sign in screen. Kept only on the
 * phone (never sent to the server), newest first, at most 3.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export const RECENT_EMAILS_KEY = 'auth.recentEmails';
export const MAX_RECENT_EMAILS = 3;

const normalize = (email: string) => email.trim().toLowerCase();

/** demonvng@gmail.com signs in again → it moves to the top; a 4th email drops the oldest. */
export function withRecentEmail(list: readonly string[], email: string): string[] {
  const value = normalize(email);
  return [value, ...list.filter((e) => e !== value)].slice(0, MAX_RECENT_EMAILS);
}

/** The saved emails that start with what is typed; none once the field holds one of them. */
export function matchingEmails(list: readonly string[], typed: string): string[] {
  const value = normalize(typed);
  if (list.includes(value)) return [];
  return list.filter((e) => e.startsWith(value));
}

function parse(saved: string | null): string[] {
  try {
    const list: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(list) ? list.filter((e): e is string => typeof e === 'string') : [];
  } catch {
    return [];
  }
}

export function useRecentEmails() {
  const [emails, setEmails] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_EMAILS_KEY)
      .then((saved) => setEmails(parse(saved)))
      .catch(() => {}); // unreadable storage: no suggestions
  }, []);

  const save = useCallback((change: (list: string[]) => string[]) => {
    setEmails((list) => {
      const next = change(list);
      AsyncStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const remember = useCallback((email: string) => save((list) => withRecentEmail(list, email)), [save]);
  const forget = useCallback((email: string) => save((list) => list.filter((e) => e !== email)), [save]);

  return { emails, remember, forget };
}
