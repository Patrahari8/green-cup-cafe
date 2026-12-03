import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { deleteEntity, importPrintedMenu, publishMenu, saveEntity } from '@/services/menuService';
import { entityId } from '@/data/menuSource';
import { formatPaise, rupeesToPaise } from '@/utils/money';
import { Modal } from '@/components/Modal';
import { Spinner } from '@/components/Spinner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { VegMark } from '@/components/VegMark';
import { useToast } from '@/store/toastStore';
import { useAdminMenu } from './useAdminMenu';
import type { Category, CustomisationGroup, MenuItem } from '@/types/models';
import { asset } from '@/utils/asset';

const ILLUSTRATIONS = ['beans', 'iced-coffee', 'mojito', 'sandwich', 'pasta', 'bread', 'juice'].map(
  (name) => `/images/illustrations/${name}.webp`,
);

export function MenuAdmin() {
  const { menu, error, commit, reload } = useAdminMenu();
  const showToast = useToast((s) => s.show);
  const [editingItem, setEditingItem] = useState<MenuItem | 'new' | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | 'new' | null>(null);
  const [search, setSearch] = useState('');

  const save = async (write: () => Promise<void>, message: string) => {
    try {
      await commit(write);
      showToast(message);
    } catch (failure) {
      console.error(failure);
      showToast('Save failed — check your admin access', 'error');
    }
  };

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (menu?.items ?? []).filter((item) => !needle || item.name.toLowerCase().includes(needle));
  }, [menu, search]);

  if (error) return <p className="rounded-xl bg-danger-tint p-3 text-danger">{error}</p>;
  if (!menu) return <Spinner label="Loading menu" />;
  if (menu.items.length === 0 && menu.categories.length === 0)
    return (
      <div className="card mx-auto max-w-md p-6 text-center">
        <h2 className="font-display text-xl font-semibold">Start from the printed menu</h2>
        <p className="mt-2 text-sm text-ink-soft">Loads the 4 sections and 72 items from FINAL GCC MENU.pdf, plus the cafe’s contact details. You can edit everything afterwards.</p>
        <ConfirmButton
          className="btn-primary mt-5"
          confirmLabel="Import 72 items?"
          onConfirm={async () => {
            try {
              const result = await importPrintedMenu();
              await reload();
              showToast(`Imported ${result.items} items in ${result.categories} sections`);
            } catch {
              showToast('Import failed — check your admin access', 'error');
            }
          }}
        >
          Import printed menu
        </ConfirmButton>
      </div>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
          <input className="field py-2.5 pl-9" placeholder={`Search ${menu.items.length} items`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button
          className="btn-ghost"
          title="Re-copy the menu to what customers and reception see"
          onClick={async () => {
            try {
              await publishMenu(menu);
              showToast('Customer menu republished');
            } catch {
              showToast('Publish failed — try again', 'error');
            }
          }}
        >
          Republish
        </button>
        <button className="btn-secondary" onClick={() => setEditingCategory('new')}><Plus className="size-4" /> Category</button>
        <button className="btn-primary" onClick={() => setEditingItem('new')}><Plus className="size-4" /> Item</button>
      </div>
      <p className="mt-2 text-xs text-ink-faint">Every change is published to the customer menu immediately. If a save reports an error, press Republish.</p>

      {menu.categories.map((category) => {
        const items = filtered.filter((item) => item.categoryId === category.id);
        if (search && items.length === 0) return null;
        return (
          <section key={category.id} className="card mt-5 overflow-hidden">
            <header className="flex items-center gap-3 border-b border-line/70 bg-paper-soft px-4 py-3">
              {category.imagePath && <img src={asset(category.imagePath)} alt="" className="h-9 w-auto" />}
              <h3 className="caps-title flex-1 text-sm">{category.name}</h3>
              {!category.active && <span className="chip bg-ink/8 text-ink-soft">Hidden</span>}
              <span className="text-xs text-ink-faint">{items.length} items</span>
              <button className="btn-ghost size-9 min-h-0 px-0" onClick={() => setEditingCategory(category)} aria-label={`Edit ${category.name}`}><Pencil className="size-4" /></button>
            </header>
            <ul className="divide-y divide-line/60">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                  {item.isVegetarian && <VegMark size={12} />}
                  <span className={`flex-1 ${item.available ? '' : 'text-ink-faint line-through'}`}>{item.name}</span>
                  <span className="w-20 text-right font-semibold tabular-nums">{formatPaise(item.pricePaise)}</span>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={item.available}
                      onChange={() => save(() => saveEntity('menuItems', { ...item, available: !item.available }), `${item.name} ${item.available ? 'marked sold out' : 'available'}`)}
                    />
                    <span className="relative h-6 w-10 rounded-full bg-ink/15 transition peer-checked:bg-green after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4" />
                    <span className="w-14">{item.available ? 'Available' : 'Sold out'}</span>
                  </label>
                  <button className="btn-ghost size-9 min-h-0 px-0" onClick={() => setEditingItem(item)} aria-label={`Edit ${item.name}`}><Pencil className="size-4" /></button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {editingItem && (
        <ItemForm
          item={editingItem === 'new' ? null : editingItem}
          categories={menu.categories}
          groups={menu.groups}
          existingIds={new Set(menu.items.map((i) => i.id))}
          nextSortOrder={Math.max(0, ...menu.items.map((i) => i.sortOrder)) + 1}
          onClose={() => setEditingItem(null)}
          onSave={async (item) => {
            await save(() => saveEntity('menuItems', item), `${item.name} saved`);
            setEditingItem(null);
          }}
          onDelete={async (item) => {
            await save(() => deleteEntity('menuItems', item.id), `${item.name} deleted`);
            setEditingItem(null);
          }}
        />
      )}
      {editingCategory && (
        <CategoryForm
          category={editingCategory === 'new' ? null : editingCategory}
          nextSortOrder={Math.max(0, ...menu.categories.map((c) => c.sortOrder)) + 1}
          itemCount={editingCategory === 'new' ? 0 : menu.items.filter((i) => i.categoryId === editingCategory.id).length}
          onClose={() => setEditingCategory(null)}
          onSave={async (category) => {
            await save(() => saveEntity('categories', category), `${category.name} saved`);
            setEditingCategory(null);
          }}
          onDelete={async (category) => {
            await save(() => deleteEntity('categories', category.id), `${category.name} deleted`);
            setEditingCategory(null);
          }}
        />
      )}
    </div>
  );
}

const itemSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  description: z.string().trim().max(200),
  categoryId: z.string().min(1, 'Pick a category'),
  price: z.string().refine((v) => rupeesToPaise(v) !== null, 'Enter a price like 80 or 79.50'),
  imagePath: z.string().max(200),
  veg: z.enum(['yes', 'no', 'unknown']),
  available: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  customisationGroupIds: z.array(z.string()),
});
type ItemValues = z.input<typeof itemSchema>;

function ItemForm({
  item,
  categories,
  groups,
  existingIds,
  nextSortOrder,
  onClose,
  onSave,
  onDelete,
}: {
  item: MenuItem | null;
  categories: Category[];
  groups: CustomisationGroup[];
  existingIds: Set<string>;
  nextSortOrder: number;
  onClose: () => void;
  onSave: (item: MenuItem) => Promise<void>;
  onDelete: (item: MenuItem) => Promise<void>;
}) {
  const { register, handleSubmit, watch, setValue, formState } = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      categoryId: item?.categoryId ?? categories[0]?.id ?? '',
      price: item ? String(item.pricePaise / 100) : '',
      imagePath: item?.imagePath ?? ILLUSTRATIONS[0],
      veg: item?.isVegetarian === true ? 'yes' : item?.isVegetarian === false ? 'no' : 'unknown',
      available: item?.available ?? true,
      sortOrder: item?.sortOrder ?? nextSortOrder,
      customisationGroupIds: item?.customisationGroupIds ?? [],
    },
  });
  const imagePath = watch('imagePath');

  const submit = handleSubmit(async (values) => {
    let id = item?.id ?? entityId(values.name, 70);
    while (!item && existingIds.has(id)) id = `${id}-x`;
    await onSave({
      id,
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      pricePaise: rupeesToPaise(values.price) ?? 0,
      imagePath: values.imagePath,
      isVegetarian: values.veg === 'unknown' ? null : values.veg === 'yes',
      available: values.available,
      sortOrder: Number(values.sortOrder),
      customisationGroupIds: values.customisationGroupIds,
    });
  });

  return (
    <Modal
      open
      title={item ? `Edit ${item.name}` : 'New menu item'}
      onClose={onClose}
      wide
      footer={
        <div className="flex gap-2 pb-1">
          {item && (
            <ConfirmButton className="btn-ghost text-danger" confirmLabel="Delete permanently?" onConfirm={() => onDelete(item)}>
              <Trash2 className="size-4" /> Delete
            </ConfirmButton>
          )}
          <button className="btn-primary ml-auto" onClick={submit} disabled={formState.isSubmitting}>Save</button>
        </div>
      }
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="item-name">Name</label>
          <input id="item-name" className="field" {...register('name')} />
          {formState.errors.name && <p className="mt-1 text-xs text-danger">{formState.errors.name.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="item-price">Price (₹)</label>
          <input id="item-price" inputMode="decimal" className="field" {...register('price')} />
          {formState.errors.price && <p className="mt-1 text-xs text-danger">{formState.errors.price.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="item-category">Category</label>
          <select id="item-category" className="field" {...register('categoryId')}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="item-description">Description <span className="text-ink-faint">(optional)</span></label>
          <textarea id="item-description" className="field min-h-20" {...register('description')} />
        </div>
        <div>
          <label className="label" htmlFor="item-veg">Vegetarian label</label>
          <select id="item-veg" className="field" {...register('veg')}>
            <option value="yes">Vegetarian</option>
            <option value="no">Non-vegetarian</option>
            <option value="unknown">Not stated</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="item-sort">Sort order</label>
          <input id="item-sort" type="number" className="field" {...register('sortOrder')} />
        </div>
        <div className="sm:col-span-2">
          <span className="label">Picture</span>
          <div className="flex flex-wrap gap-2">
            {ILLUSTRATIONS.map((path) => (
              <button
                key={path}
                type="button"
                aria-pressed={imagePath === path}
                aria-label={`Use ${path.split('/').pop()}`}
                onClick={() => setValue('imagePath', path, { shouldDirty: true })}
                className={`grid size-16 place-items-center rounded-xl border-2 bg-paper-soft ${imagePath === path ? 'border-green' : 'border-transparent'}`}
              >
                <img src={asset(path)} alt="" className="h-12 w-auto" />
              </button>
            ))}
          </div>
          <input className="field mt-2 text-sm" placeholder="/images/menu/your-photo.webp" {...register('imagePath')} />
          <p className="mt-1 text-xs text-ink-faint">Photos go in <code>public/images/menu/</code> and ship with the app (no paid storage).</p>
        </div>
        {groups.length > 0 && (
          <fieldset className="sm:col-span-2">
            <legend className="label">Customisation groups</legend>
            <div className="flex flex-wrap gap-3">
              {groups.map((group) => (
                <label key={group.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" value={group.id} {...register('customisationGroupIds')} /> {group.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" {...register('available')} /> Available to order
        </label>
      </form>
    </Modal>
  );
}

const categorySchema = z.object({
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().max(160),
  imagePath: z.string().max(200),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.boolean(),
});
type CategoryValues = z.input<typeof categorySchema>;

function CategoryForm({
  category,
  nextSortOrder,
  itemCount,
  onClose,
  onSave,
  onDelete,
}: {
  category: Category | null;
  nextSortOrder: number;
  itemCount: number;
  onClose: () => void;
  onSave: (category: Category) => Promise<void>;
  onDelete: (category: Category) => Promise<void>;
}) {
  const { register, handleSubmit, formState } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      imagePath: category?.imagePath ?? '',
      sortOrder: category?.sortOrder ?? nextSortOrder,
      active: category?.active ?? true,
    },
  });
  const submit = handleSubmit((values) =>
    onSave({ id: category?.id ?? entityId(values.name), ...values, sortOrder: Number(values.sortOrder) }),
  );

  return (
    <Modal
      open
      title={category ? `Edit ${category.name}` : 'New category'}
      onClose={onClose}
      footer={
        <div className="flex gap-2 pb-1">
          {category && (
            <ConfirmButton className="btn-ghost text-danger" disabled={itemCount > 0} confirmLabel="Delete category?" onConfirm={() => onDelete(category)}>
              <Trash2 className="size-4" /> {itemCount > 0 ? 'Has items' : 'Delete'}
            </ConfirmButton>
          )}
          <button className="btn-primary ml-auto" onClick={submit} disabled={formState.isSubmitting}>Save</button>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="cat-name">Name</label>
          <input id="cat-name" className="field" {...register('name')} />
        </div>
        <div>
          <label className="label" htmlFor="cat-desc">Description <span className="text-ink-faint">(optional)</span></label>
          <input id="cat-desc" className="field" {...register('description')} />
        </div>
        <div>
          <label className="label" htmlFor="cat-image">Illustration path</label>
          <input id="cat-image" className="field" {...register('imagePath')} />
        </div>
        <div>
          <label className="label" htmlFor="cat-sort">Sort order</label>
          <input id="cat-sort" type="number" className="field" {...register('sortOrder')} />
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('active')} /> Show on the customer menu</label>
      </form>
    </Modal>
  );
}
