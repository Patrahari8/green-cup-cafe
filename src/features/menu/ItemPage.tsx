import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Check } from 'lucide-react';
import { useMenu, useSettings } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { useCanOrder } from '@/hooks/useCanOrder';
import { formatPaise } from '@/utils/money';
import { unitPricePaise, validateSelection } from '@/utils/pricing';
import { VegMark } from '@/components/VegMark';
import { QuantityStepper } from '@/components/QuantityStepper';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';
import { useToast } from '@/store/toastStore';
import { asset } from '@/utils/asset';

export function ItemPage() {
  const { itemId = '' } = useParams();
  const navigate = useNavigate();
  const { lookup, loading, menu } = useMenu();
  const settings = useSettings();
  const orderingOpen = useCanOrder();
  const add = useCartStore((state) => state.add);
  const showToast = useToast((state) => state.show);
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);

  const item = lookup?.items.get(itemId);
  const category = menu?.categories.find((c) => c.id === item?.categoryId);
  const groups = useMemo(
    () => (item && lookup ? item.customisationGroupIds.map((id) => lookup.groups.get(id)).filter((g) => g?.active) : []),
    [item, lookup],
  );

  if (loading) return <FullPageSpinner />;
  if (!item || !lookup)
    return <EmptyState title="Item not found" body="It may have been removed from the menu." action={<button className="btn-secondary" onClick={() => navigate('/menu')}>Back to menu</button>} />;

  const selectionError = validateSelection(item, selected, lookup);
  const unit = unitPricePaise(item, selected, lookup);
  const canOrder = orderingOpen && settings.acceptingOrders && item.available;

  const toggle = (groupId: string, optionId: string, max: number) => {
    setSelected((current) => {
      const inGroup = current.filter((id) => lookup.options.get(id)?.groupId === groupId);
      if (current.includes(optionId)) return current.filter((id) => id !== optionId);
      if (max === 1) return [...current.filter((id) => !inGroup.includes(id)), optionId];
      if (max > 0 && inGroup.length >= max) return current;
      return [...current, optionId];
    });
  };

  return (
    <div className="pb-6">
      <div className="relative flex h-60 items-center justify-center overflow-hidden bg-paper-soft">
        <img src={asset('/images/illustrations/coffee-stain.webp')} alt="" className="absolute -left-10 -top-10 w-52 opacity-40" />
        {item.imagePath && <img src={asset(item.imagePath)} alt="" className="relative h-44 w-auto" />}
        <button type="button" onClick={() => navigate(-1)} className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-card/90 shadow" aria-label="Back">
          <ArrowLeft className="size-5" />
        </button>
      </div>
      <div className="px-5 pt-5">
        {category && <p className="caps-title text-[11px] text-ink-faint">{category.name}</p>}
        <div className="mt-1 flex items-start justify-between gap-4">
          <h1 className="font-display text-[26px] font-semibold leading-tight">{item.name}</h1>
          <span className="pt-1 font-display text-xl font-semibold tabular-nums">{formatPaise(item.pricePaise)}</span>
        </div>
        {item.isVegetarian && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft"><VegMark size={13} /> Vegetarian</p>
        )}
        {item.description && <p className="mt-3 leading-relaxed text-ink-soft">{item.description}</p>}
        {!item.available && <p className="mt-3 rounded-xl bg-danger-tint px-3 py-2 text-sm font-semibold text-danger">Sold out right now</p>}

        {groups.map((group) =>
          group ? (
            <fieldset key={group.id} className="mt-6">
              <legend className="flex w-full items-center justify-between">
                <span className="font-semibold">{group.name}</span>
                <span className="text-xs text-ink-faint">
                  {group.required ? 'Required' : 'Optional'}
                  {group.maxSelections > 0 && ` · up to ${group.maxSelections}`}
                </span>
              </legend>
              <div className="mt-2 space-y-2">
                {group.optionIds.map((optionId) => {
                  const option = lookup.options.get(optionId);
                  if (!option?.active) return null;
                  const checked = selected.includes(optionId);
                  return (
                    <button
                      key={optionId}
                      type="button"
                      role={group.maxSelections === 1 ? 'radio' : 'checkbox'}
                      aria-checked={checked}
                      onClick={() => toggle(group.id, optionId, group.maxSelections)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${checked ? 'border-green bg-green-tint/60' : 'border-line bg-card'}`}
                    >
                      <span className={`grid size-5 place-items-center ${group.maxSelections === 1 ? 'rounded-full' : 'rounded-md'} border ${checked ? 'border-green bg-green text-white' : 'border-ink-faint'}`}>
                        {checked && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="flex-1">{option.name}</span>
                      {option.additionalPricePaise > 0 && <span className="text-sm text-ink-soft">+{formatPaise(option.additionalPricePaise)}</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null,
        )}
      </div>

      {canOrder && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-xl items-center gap-3 border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur safe-bottom">
          <QuantityStepper value={quantity} min={1} onChange={setQuantity} label="quantity" />
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={Boolean(selectionError)}
            title={selectionError ?? undefined}
            onClick={() => {
              add(item.id, selected, quantity);
              showToast(`${item.name} added`);
              navigate(-1);
            }}
          >
            Add · {formatPaise(unit * quantity)}
          </button>
        </div>
      )}
    </div>
  );
}
