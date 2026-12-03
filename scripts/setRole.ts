// Bootstrap / repair a staff role from a trusted machine (e.g. the FIRST admin).
//   GOOGLE_APPLICATION_CREDENTIALS=~/keys/gcc-admin.json npm run set-role -- --prod owner@example.com ADMIN "Owner Name"
import { FieldValue } from 'firebase-admin/firestore';
import { auth, db } from './adminApp';

const [email, role, displayName] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
if (!email || !role || !['ADMIN', 'RECEPTION', 'KITCHEN'].includes(role)) {
  console.error('Usage: npm run set-role -- --prod|--emulator <email> <ADMIN|RECEPTION|KITCHEN> ["Display Name"]');
  process.exit(1);
}

const user = await auth.getUserByEmail(email);
await db.doc(`users/${user.uid}`).set(
  { displayName: displayName ?? user.displayName ?? email, email, role, active: true, updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp() },
  { merge: true },
);
console.log(`${email} (${user.uid}) is now ${role}.`);
