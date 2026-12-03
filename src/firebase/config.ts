import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

// Firebase web config is PUBLIC by design. Security comes from firestore.rules
// (and App Check), never from hiding these values.
const env = import.meta.env;

const REQUIRED_KEYS = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'] as const;

export const missingFirebaseConfig: string[] = REQUIRED_KEYS.filter((key) => !env[key]);
export const usingEmulators = env.VITE_USE_EMULATORS === 'true';

function createApp(): { app: FirebaseApp; auth: Auth; db: Firestore } | null {
  if (missingFirebaseConfig.length > 0) return null;

  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });

  const siteKey = env.VITE_APPCHECK_RECAPTCHA_SITE_KEY;
  if (siteKey && !usingEmulators) {
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(siteKey), isTokenAutoRefreshEnabled: true });
  }

  // Offline cache: the menu keeps working on a flaky connection and listeners
  // resume after reconnect without re-reading everything.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  const auth = getAuth(app);

  if (usingEmulators) {
    // Use the page's host so phones on the same Wi-Fi can reach the emulators too.
    const host = window.location.hostname;
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8181);
  }
  return { app, auth, db };
}

const firebase = createApp();

// When config is missing, App renders a setup screen before anything touches these.
export const auth = firebase ? firebase.auth : (undefined as unknown as Auth);
export const db = firebase ? firebase.db : (undefined as unknown as Firestore);
