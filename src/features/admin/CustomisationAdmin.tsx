import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { deleteEntity, saveEntity, saveOptionWithGroup } from '@/services/menuService';
import { entityId } from '@/data/menuSource';
import { formatPaise, rupeesToPaise } from '@/utils/money';
import { Spinner } from '@/components/Spinner';
import { ConfirmButton } from '@/components/ConfirmButton';
import { useToast } from '@/store/toastStore';
import { useAdminMenu } from './useAdminMenu';
import type { CustomisationGroup } from '@/types/models';

/**
 * The printed menu has no add-ons, so none are seeded. The owner can add groups
 * here (e.g. "Milk", "Extra cheese") and attach them to items in the Menu tab.
 */
export function CustomisationAdmin() {
  const { menu, commit } = useAdminMenu();
  const showToast = useToast((s) => s.show);
  const [groupName, setGroupName] = useState('');

  if (!menu) return <Spinner label="Loading" />;

  const save = async (write: () => Promise<void>, message: string) => {
    try {
      await commit(write);
      showToast(message);
    } catch {
      showToast('Save failed', 'error');
    }
  };

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-ink-soft">Choices customers can pick on an item, with optional extra price. The current menu PDF lists none.</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = groupName.trim();
          if (!name) return;
          void save(
            () => saveEntity('customisationGroups', { id: entityId(name, 30), name, required: false, minSelections: 0, maxSelections: 1, optionIds: [], active: true }),
            `${name} group added`,
          );
          setGroupName('');
        }}
      >
        <input className="field" placeholder="New group name, e.g. Add-ons" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
        <button className="btn-primary shrink-0"><Plus className="size-4" /> Group</button>
      </form>

      {menu.groups.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-faint">No customisation groups yet.</p>}

      {menu.groups.map((group) => (
        <GroupCard
          key={group.id}
          group={group}
          options={menu.options.filter((o) => o.groupId === group.id)}
          usedBy={menu.items.filter((i) => i.customisationGroupIds.includes(group.id)).length}
          save={save}
        />
      ))}
    </div>
  );
}

function GroupCard({
  group,
  options,
  usedBy,
  save,
}: {
  group: CustomisationGroup;
  options: { id: string; name: string; additionalPricePaise: number; active: boolean; groupId: string }[];
  usedBy: number;
  save: (write: () => Promise<void>, message: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('0');
  const update = (patch: Partial<CustomisationGroup>) => save(() => saveEntity('customisationGroups', { ...group, ...patch }), `${group.name} updated`);

  return (
    <section className="card mt-5 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h3 className="flex-1 font-display text-lg font-semibold">{group.name}</h3>
        <span className="text-xs text-ink-faint">Used by {usedBy} item{usedBy === 1 ? '' : 's'}</span>
        <ConfirmButton className="btn-ghost min-h-0 py-1.5 text-danger" disabled={usedBy > 0} confirmLabel="Delete group?" onConfirm={() => save(() => deleteEntity('customisationGroups', group.id), 'Group deleted')}>
          <Trash2 className="size-4" />
        </ConfirmButton>
      </header>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={group.required} onChange={() => update({ required: !group.required, minSelections: group.required ? 0 : 1 })} /> Required</label>
        <label className="flex items-center gap-2">
          Max choices
          <select className="field w-20 py-1.5" value={group.maxSelections} onChange={(e) => update({ maxSelections: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 0].map((n) => <option key={n} value={n}>{n === 0 ? 'Any' : n}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={group.active} onChange={() => update({ active: !group.active })} /> Active</label>
      </div>
      <ul className="mt-3 divide-y divide-line/60 rounded-xl border border-line/70">
        {options.map((option) => (
          <li key={option.id} className="flex items-center gap-3 px-3 py-2 text-sm">
            <span className={`flex-1 ${option.active ? '' : 'text-ink-faint line-through'}`}>{option.name}</span>
            <span className="tabular-nums text-ink-soft">+{formatPaise(option.additionalPricePaise)}</span>
            <button className="text-xs text-ink-soft underline" onClick={() => save(() => saveEntity('customisationOptions', { ...option, active: !option.active }), 'Option updated')}>
              {option.active ? 'Disable' : 'Enable'}
            </button>
          </li>
        ))}
        {options.length === 0 && <li className="px-3 py-3 text-sm text-ink-faint">No options yet.</li>}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const paise = rupeesToPaise(price);
          if (!name.trim() || paise === null) return;
          const option = { id: `${group.id}-${entityId(name, 40)}`, groupId: group.id, name: name.trim(), additionalPricePaise: paise, active: true };
          void save(() => saveOptionWithGroup(option, group), `${option.name} added`);
          setName('');
          setPrice('0');
        }}
      >
        <input className="field" placeholder="Option name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field w-28" inputMode="decimal" aria-label="Extra price in rupees" value={price} onChange={(e) => setPrice(e.target.value)} />
        <button className="btn-secondary shrink-0">Add</button>
      </form>
    </section>
  );
}
