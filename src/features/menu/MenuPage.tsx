import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Search, X, Plus } from 'lucide-react';
import { useMenu, useSettings } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { useCanOrder } from '@/hooks/useCanOrder';
import { formatPaise } from '@/utils/money';
import { VegMark } from '@/components/VegMark';
import { QuantityStepper } from '@/components/QuantityStepper';
import { FullPageSpinner } from '@/components/Spinner';
import { EmptyState } from '@/components/EmptyState';
import type { Category, MenuItem } from '@/types/models';
import { asset } from '@/utils/asset';

export function MenuPage() {
  const { menu, loading, error } = useMenu();
  const { categoryId } = useParams();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const sectionRefs = useRef(new Map<string, HTMLElement>());

  const categories = useMemo(
    () => [...(menu?.categories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [menu],
  );

  const itemsByCategory = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const groups = new Map<string, MenuItem[]>();
    for (const item of [...(menu?.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (needle && !item.name.toLowerCase().includes(needle)) continue;
      groups.set(item.categoryId, [...(groups.get(item.categoryId) ?? []), item]);
    }
    return groups;
  }, [menu, search]);

  // Deep link /menu/:categoryId scrolls to that section.
  useEffect(() => {
    if (!categoryId || !menu) return;
    sectionRefs.current.get(categoryId)?.scrollIntoView({ block: 'start' });
  }, [categoryId, menu]);

  // Highlight the category tab for the section in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveCategory(visible.target.id.replace('cat-', ''));
      },
      { rootMargin: '-120px 0px -60% 0px' },
    );
    sectionRefs.current.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [categories, itemsByCategory]);

  if (loading) return <FullPageSpinner label="Loading the menu" />;
  if (error && !menu)
    return <EmptyState tone="error" title="Menu unavailable" body="We couldn’t load the menu. Check your connection and try again." />;
  if (!menu || categories.length === 0)
    return <EmptyState illustration="/images/illustrations/beans.webp" title="The menu is being prepared" body="Please ask the counter for today’s menu." />;

  const resultCount = [...itemsByCategory.values()].reduce((sum, items) => sum + items.length, 0);

  return (
    <div>
      <MenuHero />
      <div className="sticky top-[61px] z-20 border-b border-line/60 bg-paper/92 backdrop-blur-md">
        <div className="px-4 pt-3">
          <label className="relative block">
            <span className="sr-only">Search the menu</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search coffee, shakes, pasta…"
              className="field rounded-full py-2.5 pl-10 pr-10"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:bg-ink/5" aria-label="Clear search">
                <X className="size-4" />
              </button>
            )}
          </label>
        </div>
        <nav aria-label="Menu categories" className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => sectionRefs.current.get(category.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                activeCategory === category.id
                  ? 'border-green bg-green text-white'
                  : 'border-line bg-card text-ink-soft hover:border-green/40'
              }`}
            >
              {category.name}
            </button>
          ))}
        </nav>
      </div>

      {resultCount === 0 && (
        <EmptyState title="Nothing matches" body={`No dishes found for “${search}”.`} action={<button className="btn-secondary" onClick={() => setSearch('')}>Clear search</button>} />
      )}

      {categories.map((category) => {
        const items = itemsByCategory.get(category.id) ?? [];
        if (items.length === 0) return null;
        return (
          <section
            key={category.id}
            id={`cat-${category.id}`}
            ref={(element) => {
              if (element) sectionRefs.current.set(category.id, element);
              else sectionRefs.current.delete(category.id);
            }}
            className="scroll-mt-[150px] px-4 pt-8"
          >
            <CategoryHeader category={category} />
            <ul className="mt-4 divide-y divide-line/60">
              {items.map((item) => (
                <MenuItemRow key={item.id} item={item} />
              ))}
            </ul>
          </section>
        );
      })}
      <p className="caps-title px-4 pb-6 pt-12 text-center text-[10px] text-ink-faint">Crafted for your perfect food experience</p>
    </div>
  );
}

function MenuHero() {
  const table = useCartStore((state) => state.table);
  const canOrder = useCanOrder();
  const settings = useSettings();
  return (
    <div className="relative overflow-hidden px-4 pb-5 pt-6">
      <img src={asset('/images/illustrations/coffee-stain.webp')} alt="" className="pointer-events-none absolute -right-10 -top-16 w-56 rotate-12 opacity-50" />
      <p className="caps-title relative text-[11px] text-ink-faint">M e n u</p>
      <h1 className="relative mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight">
        {table ? <>Welcome to <span className="italic text-green">{table.label}</span></> : <>Our <span className="italic text-green">menu</span></>}
      </h1>
      <p className="relative mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
        <VegMark size={13} /> 100% vegetarian · Pay at the counter
      </p>
      {!canOrder && (
        <p className="relative mt-3 rounded-xl bg-amber-tint px-3 py-2 text-sm text-amber">
          Browsing only — scan the QR code on your table to order.
        </p>
      )}
      {canOrder && !settings.acceptingOrders && (
        <p className="relative mt-3 rounded-xl bg-amber-tint px-3 py-2 text-sm text-amber">
          We’re not taking orders right now. Please check with the counter.
        </p>
      )}
    </div>
  );
}

/** Centred italic title between fine rules, with the menu's line art above it. */
function CategoryHeader({ category }: { category: Category }) {
  return (
    <div className="text-center">
      {category.imagePath && (
        <img src={asset(category.imagePath)} alt="" className="mx-auto mb-1 h-14 w-auto opacity-80" loading="lazy" />
      )}
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-ink/30" aria-hidden />
        <h2 className="font-display text-[24px] font-semibold italic leading-tight text-terracotta">{category.name}</h2>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-ink/30" aria-hidden />
      </div>
      {category.description && <p className="mt-1 text-sm text-ink-soft">{category.description}</p>}
    </div>
  );
}

function MenuItemRow({ item }: { item: MenuItem }) {
  const navigate = useNavigate();
  const settings = useSettings();
  const lines = useCartStore((state) => state.lines);
  const add = useCartStore((state) => state.add);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const hasOptions = item.customisationGroupIds.length > 0;
  const plainLine = lines.find((line) => line.itemId === item.id && line.optionIds.length === 0);
  const canOrder = useCanOrder() && settings.acceptingOrders && item.available;

  return (
    <li className={`flex items-center gap-3 py-3.5 ${item.available ? '' : 'opacity-55'}`}>
      <Link to={`/item/${item.id}`} className="min-w-0 flex-1">
        <div className="flex items-end">
          <span className="flex min-w-0 items-center gap-2">
            {item.isVegetarian && <VegMark size={13} />}
            <span className="font-display text-[16.5px] font-medium leading-snug">{item.name}</span>
          </span>
          <span className="leader" aria-hidden />
          <span className="font-display text-[16.5px] font-semibold tabular-nums">{formatPaise(item.pricePaise)}</span>
        </div>
        {item.description && <p className="mt-0.5 line-clamp-2 pl-[21px] text-[13px] leading-snug text-ink-soft">{item.description}</p>}
        {!item.available && <p className="mt-0.5 pl-[21px] text-xs font-semibold uppercase tracking-wide text-danger">Sold out</p>}
      </Link>
      {canOrder && (
        <div className="shrink-0">
          {plainLine && !hasOptions ? (
            <QuantityStepper size="sm" value={plainLine.quantity} onChange={(q) => setQuantity(plainLine.key, q)} label={item.name} />
          ) : (
            <button
              type="button"
              onClick={() => (hasOptions ? navigate(`/item/${item.id}`) : add(item.id, []))}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-green/40 bg-card px-3.5 text-[13px] font-bold uppercase tracking-wide text-green hover:bg-green-tint"
              aria-label={`Add ${item.name}`}
            >
              Add <Plus className="size-3.5" strokeWidth={3} />
            </button>
          )}
        </div>
      )}
    </li>
  );
}
