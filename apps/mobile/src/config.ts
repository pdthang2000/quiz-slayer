/**
 * EXPO_PUBLIC_API_URL comes from apps/mobile/.env (not committed; see .env.example).
 * At home: the Mac's LAN IP, e.g. http://192.168.1.20:3000. Later: the VPS (H-01).
 *
 * EXPO_PUBLIC_FIREBASE_*: the Firebase web app config (Firebase console → Project settings →
 * Your apps → Web app). Public by design; the service-account key never goes here (ADR-019).
 */
export const config = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(
    /\/+$/,
    '',
  ),
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  },
};
