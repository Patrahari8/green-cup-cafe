// Trusted local admin access (Firebase Admin SDK). NEVER bundled into the web app.
//  --emulator : talks to the local Emulator Suite (no credentials needed)
//  --prod     : real project; needs GOOGLE_APPLICATION_CREDENTIALS pointing at a
//               service-account JSON kept OUTSIDE the repo (see README).
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export const isEmulator = process.argv.includes('--emulator');
const isProd = process.argv.includes('--prod');

if (!isEmulator && !isProd) {
  console.error('Pass --emulator or --prod explicitly.');
  process.exit(1);
}

export const projectId = isEmulator ? 'demo-green-cup-cafe' : (process.env.FIREBASE_PROJECT_ID ?? 'the-green-cup-cafe');

if (isEmulator) {
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8181';
  process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
} else if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('Set GOOGLE_APPLICATION_CREDENTIALS to a service-account key stored outside the repo.');
  process.exit(1);
}

const app = initializeApp(isEmulator ? { projectId } : { projectId, credential: applicationDefault() });
export const db = getFirestore(app);
export const auth = getAuth(app);
