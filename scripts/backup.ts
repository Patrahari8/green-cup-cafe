// Manual backup: exports every collection to a dated JSON file under ./backups (git-ignored).
// Spark has no automatic backups — run this regularly and copy the file off this machine.
//   GOOGLE_APPLICATION_CREDENTIALS=~/keys/gcc-admin.json npm run backup -- --prod
import { mkdirSync, writeFileSync } from 'node:fs';
import { Timestamp } from 'firebase-admin/firestore';
import { db, projectId } from './adminApp';

const COLLECTIONS = ['users', 'tables', 'tableTokens', 'categories', 'menuItems', 'customisationGroups', 'customisationOptions',
  'publicMenu', 'cafeSettings', 'tableSessions', 'orders', 'orderStatusHistory', 'payments', 'billRequests', 'assistanceRequests'];

function serialise(value: unknown): unknown {
  if (value instanceof Timestamp) return { __timestamp: value.toMillis() };
  if (Array.isArray(value)) return value.map(serialise);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, serialise(v)]));
  return value;
}

const dump: Record<string, Record<string, unknown>> = {};
for (const name of COLLECTIONS) {
  const snapshot = await db.collection(name).get();
  dump[name] = Object.fromEntries(snapshot.docs.map((d) => [d.id, serialise(d.data())]));
  console.log(`${name}: ${snapshot.size}`);
}
mkdirSync('backups', { recursive: true });
const file = `backups/${projectId}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(dump));
console.log(`Saved ${file}`);
