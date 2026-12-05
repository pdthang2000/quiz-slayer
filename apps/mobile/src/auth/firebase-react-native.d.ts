/**
 * firebase/auth's package.json gives TypeScript only the web types, but Metro bundles the
 * React Native build of @firebase/auth, which also exports getReactNativePersistence
 * (Expo guide "Using Firebase", Firebase JS SDK 13.4). This declares that one function.
 */
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
