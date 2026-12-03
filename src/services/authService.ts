import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { getDoc, doc } from 'firebase/firestore';
import { auth, db } from '@/firebase/config';
import { COLLECTIONS } from '@/firebase/collections';
import type { StaffUser } from '@/types/models';

export function watchAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

/**
 * Guest customers get a Firebase anonymous UID that scopes their orders.
 * It lives in this browser's storage — clearing site data loses access to past
 * orders (the counter can still see them).
 */
export async function ensureGuestSession(): Promise<User> {
  if (auth.currentUser) return auth.currentUser;
  const credential = await signInAnonymously(auth);
  return credential.user;
}

export async function staffSignIn(email: string, password: string): Promise<void> {
  // A staff browser may hold a guest session from testing the menu; replace it.
  if (auth.currentUser?.isAnonymous) await signOut(auth);
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function staffSignOut(): Promise<void> {
  await signOut(auth);
}

/** Role doc for a signed-in staff user, or null when missing/inactive. */
export async function loadStaffProfile(uid: string): Promise<StaffUser | null> {
  const snapshot = await getDoc(doc(db, COLLECTIONS.users, uid));
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Omit<StaffUser, 'uid'>;
  return { ...data, uid };
}
