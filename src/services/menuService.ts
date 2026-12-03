import {
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { COLLECTIONS, refs } from '@/firebase/collections';
import type {
  Category,
  CustomisationGroup,
  CustomisationOption,
  MenuItem,
  PublicMenu,
} from '@/types/models';

/** Customers: one realtime listener on the compiled menu document. */
export function watchPublicMenu(
  onMenu: (menu: PublicMenu | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    refs.publicMenu(),
    (snapshot) => onMenu(snapshot.exists() ? snapshot.data() : null),
    onError,
  );
}

export interface FullMenu {
  categories: Category[];
  items: MenuItem[];
  groups: CustomisationGroup[];
  options: CustomisationOption[];
}

/** Staff: the authoritative per-entity collections. */
export async function loadFullMenu(): Promise<FullMenu> {
  const [categories, items, groups, options] = await Promise.all([
    getDocs(query(refs.categories(), orderBy('sortOrder'))),
    getDocs(query(refs.menuItems(), orderBy('sortOrder'))),
    getDocs(refs.groups()),
    getDocs(refs.options()),
  ]);
  return {
    categories: categories.docs.map((d) => d.data()),
    items: items.docs.map((d) => d.data()),
    groups: groups.docs.map((d) => d.data()),
    options: options.docs.map((d) => d.data()),
  };
}

function withoutId<T extends { id: string }>(value: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = value;
  void _id;
  return rest;
}

/** Rebuilds `publicMenu/current` from the collections (admin only). */
export async function publishMenu(menu: FullMenu): Promise<void> {
  const published = {
    categories: menu.categories.filter((c) => c.active),
    items: menu.items.filter((item) => menu.categories.some((c) => c.id === item.categoryId && c.active)),
    groups: menu.groups.filter((g) => g.active),
    options: menu.options.filter((o) => o.active && menu.groups.some((g) => g.id === o.groupId && g.active)),
    publishedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.publicMenu, 'current'), published);
}

type Entity = 'categories' | 'menuItems' | 'customisationGroups' | 'customisationOptions';

export async function saveEntity<T extends { id: string }>(entity: Entity, value: T): Promise<void> {
  await setDoc(doc(db, COLLECTIONS[entity], value.id), {
    ...withoutId(value),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteEntity(entity: Entity, id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS[entity], id));
}

/** Saves an option and keeps its group's optionIds list in step, atomically. */
export async function saveOptionWithGroup(option: CustomisationOption, group: CustomisationGroup): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, COLLECTIONS.customisationOptions, option.id), { ...withoutId(option), updatedAt: serverTimestamp() });
  const optionIds = group.optionIds.includes(option.id) ? group.optionIds : [...group.optionIds, option.id];
  batch.set(doc(db, COLLECTIONS.customisationGroups, group.id), { ...withoutId(group), optionIds, updatedAt: serverTimestamp() });
  await batch.commit();
}
