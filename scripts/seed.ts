// Seeds the real Green Cup menu (from FINAL GCC MENU.pdf) + settings.
// On the emulator it also creates demo tables and test staff logins.
//   npm run seed:emulator
//   GOOGLE_APPLICATION_CREDENTIALS=~/keys/gcc-admin.json npm run seed:prod
import { randomBytes } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { SOURCE_CAFE, SOURCE_CATEGORIES, SOURCE_ITEMS } from '../src/data/menuSource';
import { auth, db, isEmulator, projectId } from './adminApp';

const TOKEN_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const newToken = () => Array.from(randomBytes(24), (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');

async function seedMenu() {
  const existing = await db.collection('menuItems').limit(1).get();
  if (!existing.empty && !process.argv.includes('--force')) {
    console.log('Menu already present — skipping (pass --force to overwrite prices/names from the PDF).');
    return;
  }
  const batch = db.batch();
  const categories = SOURCE_CATEGORIES.map((c) => ({ id: c.id, name: c.name, description: '', imagePath: c.imagePath, sortOrder: c.sortOrder, active: true }));
  const items = SOURCE_ITEMS.map((item, index) => ({
    id: item.id,
    name: item.name,
    description: '',
    categoryId: item.categoryId,
    pricePaise: item.priceRupees * 100,
    imagePath: item.imagePath,
    isVegetarian: true, // every page of the PDF carries the VEG mark
    available: true,
    sortOrder: index + 1,
    customisationGroupIds: [] as string[],
  }));
  for (const { id, ...category } of categories) batch.set(db.doc(`categories/${id}`), { ...category, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  for (const { id, ...item } of items) batch.set(db.doc(`menuItems/${id}`), { ...item, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  batch.set(db.doc('publicMenu/current'), { categories, items, groups: [], options: [], publishedAt: FieldValue.serverTimestamp() });
  await batch.commit();
  console.log(`Seeded ${categories.length} categories and ${items.length} items.`);
}

async function seedSettings() {
  const ref = db.doc('cafeSettings/main');
  if ((await ref.get()).exists) return console.log('Settings present — skipping.');
  await ref.set({
    cafeName: SOURCE_CAFE.cafeName,
    address: SOURCE_CAFE.address,
    phone: SOURCE_CAFE.phone,
    instagram: SOURCE_CAFE.instagram,
    taxEnabled: false,
    taxRateBasisPoints: 0,
    currency: 'INR',
    acceptingOrders: true,
    updatedAt: FieldValue.serverTimestamp(),
  });
  console.log('Seeded cafe settings (tax OFF until the owner confirms a rate).');
}

/** Emulator only: demo tables + test staff. Real staff are created in the Console. */
async function seedEmulatorExtras() {
  const tables = await db.collection('tables').limit(1).get();
  if (tables.empty) {
    const batch = db.batch();
    for (let n = 1; n <= 6; n++) {
      const tableRef = db.collection('tables').doc();
      const token = newToken();
      batch.set(tableRef, { tableNumber: n, label: `Table ${n}`, token, active: true, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      batch.set(db.doc(`tableTokens/${token}`), { tableId: tableRef.id, tableNumber: n, label: `Table ${n}`, active: true });
    }
    await batch.commit();
    console.log('Created 6 demo tables.');
  }

  const staff = [
    { email: 'admin@greencup.test', displayName: 'Cafe Admin', role: 'ADMIN' },
    { email: 'reception@greencup.test', displayName: 'Front Desk', role: 'RECEPTION' },
    { email: 'kitchen@greencup.test', displayName: 'Kitchen', role: 'KITCHEN' },
  ];
  for (const member of staff) {
    const user = await auth.getUserByEmail(member.email).catch(() => auth.createUser({ email: member.email, password: 'greencup123', displayName: member.displayName }));
    await db.doc(`users/${user.uid}`).set({ displayName: member.displayName, email: member.email, role: member.role, active: true, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  }
  console.log('Test staff (emulator only, password greencup123):', staff.map((s) => s.email).join(', '));

  const sample = await db.collection('tables').where('tableNumber', '==', 1).limit(1).get();
  const token = sample.docs[0]?.get('token');
  if (token) console.log(`Customer QR link for Table 1: http://localhost:5173/t/${token}`);
}

async function main() {
  console.log(`Seeding project ${projectId}${isEmulator ? ' (emulator)' : ''}…`);
  await seedMenu();
  await seedSettings();
  if (isEmulator) await seedEmulatorExtras();
  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
