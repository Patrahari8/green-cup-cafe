import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Coffee, CupSoda, Plus, Sandwich, Search, Sunrise, UtensilsCrossed, X, type LucideIcon } from 'lucide-react';
import { useMenu, useSettings } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { useCanOrder } from '@/hooks/useCanOrder';
import { IS_STATIC } from '@/utils/appMode';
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
      { rootMargin: '-160px 0px -55% 0px' },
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
      <div className="px-4 pb-1">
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

      {/* Category tiles stay pinned under the header and follow the section in view. */}
      <div className="sticky top-[61px] z-20 border-b border-line/60 bg-paper/95 backdrop-blur-md">
        <CategoryNav
          categories={categories}
          activeId={activeCategory ?? categories[0]?.id ?? null}
          onSelect={(id) => sectionRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        />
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
            className="scroll-mt-[150px] px-4 pt-7"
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

/** Short tile labels + icons for the four printed-menu sections. */
const CATEGORY_TILES: Record<string, { label: string; Icon: LucideIcon }> = {
  'hot-beverages': { label: 'Hot', Icon: Coffee },
  'cold-beverages': { label: 'Cold', Icon: CupSoda },
  'all-day-snacks': { label: 'Snacks', Icon: Sandwich },
  // Sunrise, not an egg: this is a 100% vegetarian menu.
  breakfast: { label: 'Breakfast', Icon: Sunrise },
};

function CategoryNav({ categories, activeId, onSelect }: { categories: Category[]; activeId: string | null; onSelect: (id: string) => void }) {
  // Up to four sections fit as tiles; more (added later by an admin) fall back to scrolling pills.
  if (categories.length <= 4) {
    return (
      <nav aria-label="Menu categories" className="grid gap-2 px-4 py-3" style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}>
        {categories.map((category) => {
          const tile = CATEGORY_TILES[category.id] ?? { label: category.name.split(' ')[0] ?? category.name, Icon: UtensilsCrossed };
          const active = activeId === category.id;
          return (
            <button
              key={category.id}
              type="button"
              aria-current={active ? 'true' : undefined}
              aria-label={category.name}
              onClick={() => onSelect(category.id)}
              className={`flex h-[62px] flex-col items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold transition ${
                active ? 'border-forest-800 bg-forest-800 text-cream shadow-sm' : 'border-line bg-card text-ink hover:border-green/40'
              }`}
            >
              <tile.Icon className="size-5" strokeWidth={1.8} />
              {tile.label}
            </button>
          );
        })}
      </nav>
    );
  }
  return (
    <nav aria-label="Menu categories" className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelect(category.id)}
          className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
            activeId === category.id ? 'border-green bg-green text-white' : 'border-line bg-card text-ink-soft hover:border-green/40'
          }`}
        >
          {category.name}
        </button>
      ))}
    </nav>
  );
}

function MenuHero() {
  const table = useCartStore((state) => state.table);
  const canOrder = useCanOrder();
  const settings = useSettings();
  return (
    // Bold two-tone headline on the cream sheet (veg is already in the header pill).
    <div className="relative px-5 pb-3 pt-5">
      <h1 className="font-display text-[34px] font-bold leading-none tracking-tight text-forest-900">
        {table ? (
          <>Welcome to <span className="text-terracotta">{table.label}</span></>
        ) : (
          <>Our <span className="text-terracotta">Menu</span></>
        )}
      </h1>
      <p className="mt-1.5 text-[15px] text-ink-soft">
        {IS_STATIC ? 'Order on WhatsApp · Pay at the counter' : 'Order from your phone · Pay at the counter'}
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
