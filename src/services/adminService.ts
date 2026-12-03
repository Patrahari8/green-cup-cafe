import {
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { COLLECTIONS, refs } from '@/firebase/collections';
import { newTableToken } from '@/utils/random';
import type { CafeSettings, StaffRole, StaffUser, Table } from '@/types/models';

// ---------- tables & QR ----------

export async function listTables(): Promise<Table[]> {
  const snapshot = await getDocs(query(refs.tables(), orderBy('tableNumber')));
  return snapshot.docs.map((d) => d.data());
}

/** Creates the private table doc and its public token lookup together. */
export async function createTable(tableNumber: number, label: string): Promise<void> {
  const token = newTableToken();
  const tableRef = doc(refs.tables());
  const batch = writeBatch(db);
  batch.set(doc(db, COLLECTIONS.tables, tableRef.id), {
    tableNumber,
    label,
    token,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, COLLECTIONS.tableTokens, token), { tableId: tableRef.id, tableNumber, label, active: true });
  await batch.commit();
}

export async function setTableActive(table: Table, active: boolean): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.tables, table.id), { active, updatedAt: serverTimestamp() });
  batch.update(doc(db, COLLECTIONS.tableTokens, table.token), { active });
  await batch.commit();
}

/** Issues a new QR token and kills the old one (e.g. a printed QR was copied). */
export async function rotateTableToken(table: Table): Promise<void> {
  const token = newTableToken();
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.tables, table.id), { token, updatedAt: serverTimestamp() });
  batch.update(doc(db, COLLECTIONS.tableTokens, table.token), { active: false });
  batch.set(doc(db, COLLECTIONS.tableTokens, token), {
    tableId: table.id,
    tableNumber: table.tableNumber,
    label: table.label,
    active: table.active,
  });
  await batch.commit();
}

export function tableUrl(token: string): string {
  return `${window.location.origin}/t/${token}`;
}

// ---------- staff ----------

export async function listStaff(): Promise<StaffUser[]> {
  const snapshot = await getDocs(refs.users());
  return snapshot.docs.map((d) => {
    const { id, ...rest } = d.data();
    return { ...rest, uid: id };
  });
}

/**
 * Links an existing Firebase Auth account (created in the console) to a role.
 * Rules forbid anyone editing their own role doc.
 */
export async function saveStaff(uid: string, values: { displayName: string; email: string; role: StaffRole; active: boolean }, isNew: boolean) {
  await setDoc(doc(db, COLLECTIONS.users, uid), {
    ...values,
    ...(isNew ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

// ---------- settings ----------

export async function saveSettings(settings: CafeSettings): Promise<void> {
  await setDoc(refs.settings(), { ...settings, updatedAt: serverTimestamp() } as CafeSettings);
}
