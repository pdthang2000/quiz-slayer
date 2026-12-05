/**
 * Firebase Authentication for the app (ADR-019). Slice 8a: used only by the spike screen.
 * The web config comes from apps/mobile/.env (EXPO_PUBLIC_FIREBASE_*). It is not a secret:
 * it only names the Firebase project; access is guarded by Firebase's own rules.
 * The sign-in is kept in AsyncStorage, so it survives an app restart.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { type Auth, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { config } from '../config';

let auth: Auth | null = null;

/** True when apps/mobile/.env has the Firebase project's config. */
export function isFirebaseConfigured(): boolean {
  const f = config.firebase;
  return Boolean(f.apiKey && f.authDomain && f.projectId && f.appId);
}

/** The Firebase Auth instance, created once. Throws when the config is missing. */
export function firebaseAuth(): Auth {
  if (auth) return auth;
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase config missing: fill EXPO_PUBLIC_FIREBASE_* in apps/mobile/.env');
  }
  if (getApps().length > 0) {
    // Fast Refresh re-runs this module; initializeAuth may only run once per app.
    auth = getAuth(getApp());
    return auth;
  }
  const app = initializeApp(config.firebase);
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  return auth;
}
