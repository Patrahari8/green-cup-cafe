// Security-rules tests against the Firestore emulator.
// Run: `npm run test:rules` (starts its own emulator), or with an emulator already
// running: `FIRESTORE_EMULATOR_HOST=127.0.0.1:8181 npx vitest run --config vitest.rules.config.ts`
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const TOKEN = 'tok1234567890abcdefXYZ';
const DEAD_TOKEN = 'dead1234567890abcdefXYZ';
let env: RulesTestEnvironment;

const [host = '127.0.0.1', port = '8181'] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8181').split(':');

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-gcc-rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/admin'), { displayName: 'A', email: 'a@x', role: 'ADMIN', active: true });
    await setDoc(doc(db, 'users/reception'), { displayName: 'R', email: 'r@x', role: 'RECEPTION', active: true });
    await setDoc(doc(db, 'users/kitchen'), { displayName: 'K', email: 'k@x', role: 'KITCHEN', active: true });
    await setDoc(doc(db, 'users/former'), { displayName: 'F', email: 'f@x', role: 'RECEPTION', active: false });
    await setDoc(doc(db, `tableTokens/${TOKEN}`), { tableId: 't1', tableNumber: 1, label: 'Table 1', active: true });
    await setDoc(doc(db, `tableTokens/${DEAD_TOKEN}`), { tableId: 't2', tableNumber: 2, label: 'Table 2', active: false });
    await setDoc(doc(db, 'tables/t1'), { tableNumber: 1, label: 'Table 1', token: TOKEN, active: true, currentSessionId: 's1' });
    await setDoc(doc(db, 'tables/t3'), { tableNumber: 3, label: 'Table 3', token: 'x', active: true, currentSessionId: null });
    await setDoc(doc(db, 'tableSessions/s1'), { tableId: 't1', tableNumber: 1, status: 'OPEN', openedBy: 'reception', closedAt: null, closedBy: null });
    await setDoc(doc(db, 'publicMenu/current'), { categories: [], items: [], groups: [], options: [] });
    await setDoc(doc(db, 'cafeSettings/main'), { cafeName: 'GCC', acceptingOrders: true });
  });
});

/** Signed-in anonymous customer. */
const guest = (uid = 'guest1') => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
/** Signed-in email/password staff member. */
const staff = (uid: string) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();

function newOrder(overrides: Record<string, unknown> = {}, uid = 'guest1') {
  return {
    orderRef: 'GC-ABCD',
    tableId: 't1',
    tableToken: TOKEN,
    tableNumber: 1,
    tableSessionId: null,
    customerUid: uid,
    customerName: 'Asha',
    customerNote: '',
    items: 'cappuccino*2',
    status: 'PLACED',
    paymentStatus: 'UNPAID',
    open: true,
    verifiedItems: null,
    verifiedSubtotalPaise: null,
    verifiedTaxPaise: null,
    verifiedTotalPaise: null,
    paidPaise: 0,
    currency: 'INR',
    rejectReason: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function seedOrder(id: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `orders/${id}`), { ...newOrder(), createdAt: new Date(), updatedAt: new Date(), ...data });
  });
}

/** Payment doc + order update in one batch, linked by lastPaymentId (as staffService does). */
function paymentBatch(
  db: ReturnType<typeof staff>,
  orderId: string,
  payment: { amountPaise: number; status?: 'RECEIVED' | 'REFUNDED' },
  order: Record<string, unknown>,
) {
  const batch = writeBatch(db);
  const paymentRef = doc(collection(db, 'payments'));
  batch.set(paymentRef, { orderId, tableId: 't1', method: 'UPI', status: 'RECEIVED', receivedBy: 'reception', referenceNote: '', createdAt: serverTimestamp(), ...payment });
  batch.update(doc(db, `orders/${orderId}`), { ...order, lastPaymentId: paymentRef.id, updatedAt: serverTimestamp() });
  return batch;
}

const acceptedFields = {
  status: 'ACCEPTED',
  verifiedItems: [{ itemId: 'cappuccino', name: 'Cappuccino', quantity: 2, unitPricePaise: 5000, options: [], lineTotalPaise: 10000 }],
  verifiedSubtotalPaise: 10000,
  verifiedTaxPaise: 0,
  verifiedTotalPaise: 10000,
};

describe('public data', () => {
  it('anyone can read the public menu and settings', async () => {
    await assertSucceeds(getDoc(doc(nobody(), 'publicMenu/current')));
    await assertSucceeds(getDoc(doc(nobody(), 'cafeSettings/main')));
  });
  it('a table token can be fetched by id but not listed', async () => {
    await assertSucceeds(getDoc(doc(nobody(), `tableTokens/${TOKEN}`)));
    await assertFails(getDocs(collection(nobody(), 'tableTokens')));
  });
  it('customers cannot read private table records or menu collections', async () => {
    await assertFails(getDoc(doc(guest(), 'tables/t1')));
    await assertFails(getDocs(collection(guest(), 'menuItems')));
  });
  it('only admins write the menu', async () => {
    await assertFails(setDoc(doc(guest(), 'publicMenu/current'), { items: [] }));
    await assertFails(setDoc(doc(staff('reception'), 'menuItems/x'), { pricePaise: 100, available: true }));
    await assertSucceeds(setDoc(doc(staff('admin'), 'menuItems/x'), { pricePaise: 100, available: true }));
    await assertFails(setDoc(doc(staff('admin'), 'menuItems/y'), { pricePaise: 10.5, available: true }));
  });
});

describe('staff role documents', () => {
  it('nobody can create or change their own role', async () => {
    await assertFails(setDoc(doc(guest('eve'), 'users/eve'), { displayName: 'E', email: 'e@x', role: 'ADMIN', active: true, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(staff('admin'), 'users/admin'), { role: 'KITCHEN', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(staff('reception'), 'users/reception'), { role: 'ADMIN', updatedAt: serverTimestamp() }));
  });
  it('admin can link another staff account', async () => {
    await assertSucceeds(setDoc(doc(staff('admin'), 'users/new'), { displayName: 'N', email: 'n@x', role: 'KITCHEN', active: true, updatedAt: serverTimestamp() }));
  });
  it('staff read only their own role doc', async () => {
    await assertSucceeds(getDoc(doc(staff('kitchen'), 'users/kitchen')));
    await assertFails(getDoc(doc(staff('kitchen'), 'users/admin')));
  });
});

describe('customer order creation', () => {
  it('a guest can place a valid PLACED order', async () => {
    await assertSucceeds(setDoc(doc(guest(), 'orders/o1'), newOrder()));
  });
  it('requires sign-in', async () => {
    await assertFails(setDoc(doc(nobody(), 'orders/o1'), newOrder()));
  });
  it('cannot impersonate another customer', async () => {
    await assertFails(setDoc(doc(guest('guest1'), 'orders/o1'), newOrder({}, 'someone-else')));
  });
  it.each([
    ['status beyond PLACED', { status: 'ACCEPTED' }],
    ['payment status', { paymentStatus: 'PAID' }],
    ['paid amount', { paidPaise: 500 }],
    ['verified total', { verifiedTotalPaise: 1 }],
    ['session id', { tableSessionId: 's1' }],
    ['acceptedBy (extra key)', { acceptedBy: 'guest1' }],
    ['client timestamp', { createdAt: new Date('2020-01-01') }],
    ['empty items', { items: '' }],
    ['too many lines', { items: Array.from({ length: 21 }, () => 'x*1').join(';') }],
    ['long note', { customerNote: 'x'.repeat(301) }],
  ])('rejects a customer-set %s', async (_label, overrides) => {
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder(overrides)));
  });
  it.each([
    ['a list instead of the string form', [{ itemId: 'x', quantity: 1, options: '' }]],
    ['a zero quantity', 'x*0'],
    ['quantity above 20', 'x*21'],
    ['a smuggled price', 'x*1;price=100'],
    ['upper-case ids', 'Nachos*1'],
    ['21 lines', Array.from({ length: 21 }, () => 'x*1').join(';')],
    ['an oversized string', `${'a'.repeat(80)}*1;`.repeat(60)],
  ])('rejects items with %s', async (_label, items) => {
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder({ items })));
  });
  it('accepts the largest allowed order (20 lines × 4 options)', async () => {
    const items = Array.from({ length: 20 }, (_, i) => `item-${i}*20:milk-oat,extra-shot,syrup-hazelnut,less-sugar`).join(';');
    await assertSucceeds(setDoc(doc(guest(), 'orders/o1'), newOrder({ items })));
  });
  it('order number must be GC-XXXX', async () => {
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder({ orderRef: 'T1-ABCD' })));
    await assertFails(setDoc(doc(guest(), 'orders/o2'), newOrder({ orderRef: 'GC-ABCD-evil' })));
  });
  it.each([
    ['missing', undefined],
    ['too short', 'A'],
    ['only spaces', '    '],
    ['too long', 'x'.repeat(41)],
    ['not text', 42],
  ])('requires a customer name (%s)', async (_label, customerName) => {
    const order: Record<string, unknown> = newOrder({ customerName });
    if (customerName === undefined) delete order.customerName;
    await assertFails(setDoc(doc(guest(), 'orders/o1'), order));
  });
  it('rejects unknown, deactivated or mismatched tables', async () => {
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder({ tableToken: 'nope1234567890abcdefXYZ' })));
    await assertFails(setDoc(doc(guest(), 'orders/o2'), newOrder({ tableToken: DEAD_TOKEN, tableId: 't2', tableNumber: 2 })));
    await assertFails(setDoc(doc(guest(), 'orders/o3'), newOrder({ tableNumber: 9 })));
  });
  it('rejects orders while the cafe is not accepting', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'cafeSettings/main'), { acceptingOrders: false }));
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder()));
  });
  it('a retried create with the same id is denied (no duplicate, no overwrite)', async () => {
    await assertSucceeds(setDoc(doc(guest(), 'orders/o1'), newOrder()));
    await assertFails(setDoc(doc(guest(), 'orders/o1'), newOrder()));
  });
});

describe('customer order reads & updates', () => {
  beforeEach(async () => {
    await seedOrder('mine', { customerUid: 'guest1' });
    await seedOrder('theirs', { customerUid: 'guest2' });
  });
  it('reads only own orders', async () => {
    await assertSucceeds(getDoc(doc(guest('guest1'), 'orders/mine')));
    await assertFails(getDoc(doc(guest('guest1'), 'orders/theirs')));
    await assertSucceeds(getDocs(query(collection(guest('guest1'), 'orders'), where('customerUid', '==', 'guest1'))));
    await assertFails(getDocs(collection(guest('guest1'), 'orders')));
  });
  it('can cancel own PLACED order only', async () => {
    await assertSucceeds(updateDoc(doc(guest('guest1'), 'orders/mine'), { status: 'CANCELLED', open: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(guest('guest1'), 'orders/theirs'), { status: 'CANCELLED', open: false, updatedAt: serverTimestamp() }));
  });
  it('cannot cancel once accepted, or change anything else', async () => {
    await seedOrder('accepted', { customerUid: 'guest1', ...acceptedFields });
    await assertFails(updateDoc(doc(guest('guest1'), 'orders/accepted'), { status: 'CANCELLED', open: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(guest('guest1'), 'orders/mine'), { status: 'ACCEPTED', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(guest('guest1'), 'orders/mine'), { items: 'x*1', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(guest('guest1'), 'orders/mine'), { paymentStatus: 'PAID', updatedAt: serverTimestamp() }));
  });
});

describe('reception', () => {
  beforeEach(async () => {
    await seedOrder('o1', {});
  });
  it('accepts with a verified snapshot', async () => {
    await assertSucceeds(updateDoc(doc(staff('reception'), 'orders/o1'), { ...acceptedFields, acceptedBy: 'reception', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('cannot accept with an inconsistent total or as someone else', async () => {
    await assertFails(updateDoc(doc(staff('reception'), 'orders/o1'), { ...acceptedFields, verifiedTotalPaise: 1, acceptedBy: 'reception', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(staff('reception'), 'orders/o1'), { ...acceptedFields, acceptedBy: 'admin', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('inactive staff are locked out', async () => {
    await assertFails(getDoc(doc(staff('former'), 'orders/o1')));
    await assertFails(updateDoc(doc(staff('former'), 'orders/o1'), { ...acceptedFields, acceptedBy: 'former', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('rejects with a reason and closes the order', async () => {
    await assertSucceeds(updateDoc(doc(staff('reception'), 'orders/o1'), { status: 'REJECTED', rejectReason: 'Kitchen closed', open: false, updatedAt: serverTimestamp() }));
  });
  it('a paid order that is cancelled stays open until refunded', async () => {
    await seedOrder('paid', { ...acceptedFields, paidPaise: 10000, paymentStatus: 'PAID' });
    const db = staff('reception');
    await assertFails(updateDoc(doc(db, 'orders/paid'), { status: 'CANCELLED', rejectReason: 'x', open: false, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'orders/paid'), { status: 'CANCELLED', rejectReason: 'x', open: true, updatedAt: serverTimestamp() }));
    await assertSucceeds(paymentBatch(db, 'paid', { amountPaise: 10000, status: 'REFUNDED' }, { paidPaise: 0, paymentStatus: 'REFUNDED', open: false }).commit());
  });
  it('cannot skip straight to SERVED', async () => {
    await assertFails(updateDoc(doc(staff('reception'), 'orders/o1'), { status: 'SERVED', servedAt: serverTimestamp(), open: true, updatedAt: serverTimestamp() }));
  });
  it('records a payment together with the order total moving', async () => {
    await seedOrder('o2', { ...acceptedFields, status: 'SERVED' });
    const db = staff('reception');
    await assertSucceeds(paymentBatch(db, 'o2', { amountPaise: 10000 }, { paidPaise: increment(10000), paymentStatus: 'PAID', open: false }).commit());
  });
  it('a payment doc alone (order not updated) is denied', async () => {
    await seedOrder('o3', { ...acceptedFields, status: 'SERVED' });
    await assertFails(addDoc(collection(staff('reception'), 'payments'), { orderId: 'o3', tableId: 't1', amountPaise: 10000, method: 'CASH', status: 'RECEIVED', receivedBy: 'reception', referenceNote: '', createdAt: serverTimestamp() }));
  });
  it('order payment fields cannot change without a new payment doc', async () => {
    await seedOrder('o5', { ...acceptedFields, status: 'SERVED' });
    const db = staff('reception');
    await assertFails(updateDoc(doc(db, 'orders/o5'), { paidPaise: 10000, paymentStatus: 'PAID', open: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'orders/o5'), { paidPaise: 10000, paymentStatus: 'PAID', open: false, lastPaymentId: 'ghost', updatedAt: serverTimestamp() }));
  });
  it('two payment docs for one order change are denied (no double counting)', async () => {
    await seedOrder('o6', { ...acceptedFields, status: 'SERVED' });
    const db = staff('reception');
    const batch = paymentBatch(db, 'o6', { amountPaise: 10000 }, { paidPaise: increment(10000), paymentStatus: 'PAID', open: false });
    batch.set(doc(collection(db, 'payments')), { orderId: 'o6', tableId: 't1', amountPaise: 10000, method: 'CASH', status: 'RECEIVED', receivedBy: 'reception', referenceNote: '', createdAt: serverTimestamp() });
    await assertFails(batch.commit());
  });
  it('payment status must match the amount', async () => {
    await seedOrder('o4', { ...acceptedFields, status: 'SERVED' });
    const db = staff('reception');
    await assertFails(paymentBatch(db, 'o4', { amountPaise: 4000 }, { paidPaise: increment(4000), paymentStatus: 'PAID', open: false }).commit());
  });
  it('serving a ₹0 order closes it; serving an unpaid order keeps it open', async () => {
    await seedOrder('free', { ...acceptedFields, status: 'READY', verifiedSubtotalPaise: 0, verifiedTotalPaise: 0 });
    await seedOrder('due', { ...acceptedFields, status: 'READY' });
    const db = staff('reception');
    await assertFails(updateDoc(doc(db, 'orders/free'), { status: 'SERVED', servedAt: serverTimestamp(), open: true, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'orders/free'), { status: 'SERVED', servedAt: serverTimestamp(), open: false, updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'orders/due'), { status: 'SERVED', servedAt: serverTimestamp(), open: true, updatedAt: serverTimestamp() }));
  });
  it('an unpaid served order can be written off; a part-paid one cannot', async () => {
    await seedOrder('walkout', { ...acceptedFields, status: 'SERVED' });
    await seedOrder('partpaid', { ...acceptedFields, status: 'SERVED', paidPaise: 4000, paymentStatus: 'PARTIALLY_PAID' });
    const db = staff('reception');
    await assertSucceeds(updateDoc(doc(db, 'orders/walkout'), { status: 'CANCELLED', rejectReason: 'walked out', open: false, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'orders/partpaid'), { status: 'CANCELLED', rejectReason: 'x', open: true, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(staff('kitchen'), 'orders/walkout'), { status: 'SERVED', updatedAt: serverTimestamp() }));
  });
  it('accept cannot attach a table session', async () => {
    await assertFails(updateDoc(doc(staff('reception'), 'orders/o1'), { ...acceptedFields, tableSessionId: 'made-up', acceptedBy: 'reception', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('status history must match the transition in the same batch', async () => {
    const db = staff('reception');
    await seedOrder('h1', acceptedFields);
    await assertFails(addDoc(collection(db, 'orderStatusHistory'), { orderId: 'h1', fromStatus: 'ACCEPTED', toStatus: 'SERVED', changedBy: 'reception', changedAt: serverTimestamp(), note: '' }));
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders/h1'), { status: 'READY', readyAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(collection(db, 'orderStatusHistory')), { orderId: 'h1', fromStatus: 'ACCEPTED', toStatus: 'READY', changedBy: 'reception', changedAt: serverTimestamp(), note: '' });
    await assertSucceeds(batch.commit());
  });
});

describe('table sessions (unused)', () => {
  it('are read-only for everyone', async () => {
    const db = staff('reception');
    await assertSucceeds(getDoc(doc(db, 'tableSessions/s1')));
    await assertFails(setDoc(doc(db, 'tableSessions/new1'), { tableId: 't3', tableNumber: 3, status: 'OPEN', openedAt: serverTimestamp(), openedBy: 'reception', closedAt: null, closedBy: null }));
    await assertFails(updateDoc(doc(db, 'tables/t1'), { currentSessionId: null }));
  });
});

describe('marking ready (reception only, no kitchen screen)', () => {
  beforeEach(async () => {
    await seedOrder('placed', {});
    await seedOrder('accepted', acceptedFields);
    await seedOrder('legacy', { ...acceptedFields, status: 'PREPARING' });
  });
  it('reception moves ACCEPTED → READY (and legacy PREPARING → READY)', async () => {
    const db = staff('reception');
    await assertSucceeds(updateDoc(doc(db, 'orders/accepted'), { status: 'READY', readyAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'orders/legacy'), { status: 'READY', readyAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('PREPARING is no longer set', async () => {
    await assertFails(updateDoc(doc(staff('reception'), 'orders/accepted'), { status: 'PREPARING', preparingAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  it('a legacy kitchen login can read orders but change nothing and see no money', async () => {
    const db = staff('kitchen');
    await assertSucceeds(getDoc(doc(db, 'orders/accepted')));
    await assertFails(updateDoc(doc(db, 'orders/accepted'), { status: 'READY', readyAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'orders/placed'), { ...acceptedFields, acceptedBy: 'kitchen', acceptedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(getDocs(collection(db, 'payments')));
  });
});

describe('customer requests', () => {
  it('guest can raise a bill request for a valid table', async () => {
    await assertSucceeds(addDoc(collection(guest(), 'billRequests'), { tableId: 't1', tableToken: TOKEN, tableNumber: 1, customerUid: 'guest1', status: 'OPEN', createdAt: serverTimestamp() }));
  });
  it('rejects requests for a dead table or pre-resolved', async () => {
    await assertFails(addDoc(collection(guest(), 'billRequests'), { tableId: 't2', tableToken: DEAD_TOKEN, tableNumber: 2, customerUid: 'guest1', status: 'OPEN', createdAt: serverTimestamp() }));
    await assertFails(addDoc(collection(guest(), 'assistanceRequests'), { tableId: 't1', tableToken: TOKEN, tableNumber: 1, customerUid: 'guest1', status: 'RESOLVED', message: '', createdAt: serverTimestamp() }));
  });
  it('kitchen cannot see bill requests; reception can resolve them', async () => {
    const ref = await addDoc(collection(guest(), 'assistanceRequests'), { tableId: 't1', tableToken: TOKEN, tableNumber: 1, customerUid: 'guest1', status: 'OPEN', message: 'Water', createdAt: serverTimestamp() });
    await assertFails(getDocs(collection(staff('kitchen'), 'billRequests')));
    await assertSucceeds(updateDoc(doc(staff('reception'), `assistanceRequests/${ref.id}`), { status: 'RESOLVED', resolvedBy: 'reception', resolvedAt: serverTimestamp() }));
  });
});

describe('table admin', () => {
  it('only admins create tables and tokens', async () => {
    await assertFails(setDoc(doc(staff('reception'), 'tables/t9'), { tableNumber: 9, label: 'T9', token: 'x', active: true }));
    await assertSucceeds(setDoc(doc(staff('admin'), 'tableTokens/abcdefghijklmnopqrstu'), { tableId: 't9', tableNumber: 9, label: 'T9', active: true }));
  });
});
