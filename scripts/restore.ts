// Restores a backup JSON written by scripts/backup.ts. Overwrites docs with the same id.
//   npm run restore -- --emulator backups/file.json      (try it on the emulator first!)
//   GOOGLE_APPLICATION_CREDENTIALS=... npm run restore -- --prod backups/file.json --yes
import { readFileSync } from 'node:fs';
import { Timestamp } from 'firebase-admin/firestore';
import { db, isEmulator } from './adminApp';

const file = process.argv.slice(2).find((arg) => arg.endsWith('.json'));
if (!file) {
  console.error('Usage: npm run restore -- --emulator|--prod <backup.json> [--yes]');
  process.exit(1);
}
if (!isEmulator && !process.argv.includes('--yes')) {
  console.error('Restoring to production overwrites live data. Re-run with --yes if you are sure.');
  process.exit(1);
}

function revive(value: unknown): unknown {
  if (value && typeof value === 'object' && '__timestamp' in value) return Timestamp.fromMillis((value as { __timestamp: number }).__timestamp);
  if (Array.isArray(value)) return value.map(revive);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, revive(v)]));
  return value;
}

const dump = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Record<string, Record<string, unknown>>>;
for (const [collection, docs] of Object.entries(dump)) {
  const entries = Object.entries(docs);
  for (let i = 0; i < entries.length; i += 400) {
    const batch = db.batch();
    for (const [id, data] of entries.slice(i, i + 400)) batch.set(db.doc(`${collection}/${id}`), revive(data) as Record<string, unknown>);
    await batch.commit();
  }
  console.log(`${collection}: restored ${entries.length}`);
}
