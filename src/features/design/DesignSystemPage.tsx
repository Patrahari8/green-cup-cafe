import { useState, type ReactNode } from 'react';
import { BellRing, Plus, ReceiptText, ShoppingBag } from 'lucide-react';
import { Logo, type LogoTone } from '@/components/Logo';
import { VegMark } from '@/components/VegMark';
import { QuantityStepper } from '@/components/QuantityStepper';
import { OrderStatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { ConfirmButton } from '@/components/ConfirmButton';
import { QrCard } from '@/features/admin/QrCard';
import { formatPaise } from '@/utils/money';
import { ORDER_STATUSES } from '@/types/models';
import { asset } from '@/utils/asset';

/**
 * Living style guide: every swatch and component here is the real token/component
 * the app uses, so this page cannot drift from production.
 */

interface Swatch {
  name: string;
  token: string;
  hex: string;
  use: string;
  dark?: boolean;
}

const BRAND: Swatch[] = [
  { name: 'Forest 900', token: 'forest-900', hex: '#163319', use: 'Deepest shade, kitchen accents', dark: true },
  { name: 'Forest 800', token: 'forest-800', hex: '#1F4423', use: 'Logo ink, hero band, headings on paper', dark: true },
  { name: 'Forest 700', token: 'forest-700', hex: '#24502A', use: 'Primary actions (“green”)', dark: true },
  { name: 'Forest 600', token: 'forest-600', hex: '#2F6B34', use: 'Hover glow, hero highlight', dark: true },
  { name: 'Sage 300', token: 'sage-300', hex: '#A9C29A', use: 'Secondary text on forest' },
  { name: 'Sage 100', token: 'sage-100', hex: '#E2EADB', use: 'Tints, selected states' },
];

const NEUTRALS: Swatch[] = [
  { name: 'Cream', token: 'cream', hex: '#F7F2E8', use: 'Logo disc, text on forest' },
  { name: 'Paper', token: 'paper', hex: '#EFE8DE', use: 'App background (menu paper)' },
  { name: 'Paper deep', token: 'paper-deep', hex: '#E4D9CA', use: 'Desktop backdrop' },
  { name: 'Card', token: 'card', hex: '#FBF8F3', use: 'Cards, inputs' },
  { name: 'Line', token: 'line', hex: '#DDD2C4', use: 'Borders, dividers' },
  { name: 'Ink', token: 'ink', hex: '#1E1B17', use: 'Body text', dark: true },
  { name: 'Ink soft', token: 'ink-soft', hex: '#5E5448', use: 'Secondary text (6.1:1)', dark: true },
  { name: 'Ink faint', token: 'ink-faint', hex: '#6F6558', use: 'Hints, captions (4.7:1)', dark: true },
];

const ACCENTS: Swatch[] = [
  { name: 'Sepia', token: 'sepia', hex: '#A88B6C', use: 'Line illustrations, icons' },
  { name: 'Coffee', token: 'coffee', hex: '#6B4A2E', use: 'Warm accent, sparingly', dark: true },
  { name: 'Terracotta', token: 'terracotta', hex: '#A5552F', use: '“Hungry? Thirsty?” headlines (4.5:1 on cream)', dark: true },
  { name: 'Veg', token: 'veg', hex: '#007F00', use: 'Veg mark only', dark: true },
  { name: 'Amber', token: 'amber', hex: '#8A5409', use: 'Waiting / attention', dark: true },
  { name: 'Danger', token: 'danger', hex: '#A23B2A', use: 'Reject, cancel, errors', dark: true },
];

const ILLUSTRATIONS = ['beans', 'iced-coffee', 'mojito', 'sandwich', 'pasta', 'bread', 'juice', 'flowers', 'coffee-stain'];

export function DesignSystemPage() {
  const [quantity, setQuantity] = useState(2);
  return (
    <div className="min-h-dvh bg-paper">
      <header className="relative overflow-hidden bg-forest-800 px-6 py-12 text-cream">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(90% 90% at 85% 0%, var(--color-forest-600), transparent 60%)' }} />
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center gap-8">
          <Logo tone="cream" size={120} />
          <div>
            <p className="caps-title text-[11px] text-sage-300">Brand & UI kit</p>
            <h1 className="mt-1 font-display text-4xl font-semibold sm:text-5xl">Green Cup design system</h1>
            <p className="mt-2 max-w-xl text-sage-200">
              Forest green from the logo, paper and ink from the printed menu, and the menu’s own line art.
              Every element below is the live component used in the app.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-6 py-12">
        <Section title="Logo" kicker="01" note="The engraved badge from the menu, recoloured. Keep clear space of ¼ the logo width; never stretch, rotate or add effects.">
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ['forest', 'Forest — default on paper', 'bg-paper'],
                ['cream', 'Cream — on forest / dark', 'bg-forest-800'],
                ['classic', 'Classic — print, monochrome', 'bg-card'],
              ] as [LogoTone, string, string][]
            ).map(([tone, label, bg]) => (
              <figure key={tone} className={`grid place-items-center rounded-3xl border border-line p-8 ${bg}`}>
                <Logo tone={tone} size={150} />
                <figcaption className={`mt-4 text-sm ${tone === 'cream' ? 'text-sage-200' : 'text-ink-soft'}`}>{label}</figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-5">
              <Logo size={44} />
              <span className="leading-none">
                <span className="block font-display text-xs italic text-ink-soft">The</span>
                <span className="block font-display text-xl font-semibold tracking-tight">Green Cup Cafe</span>
              </span>
              <span className="ml-auto text-xs text-ink-faint">Header lockup</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-forest-800 p-5 text-cream">
              <span className="leading-none">
                <span className="block font-display text-sm italic text-sage-200">The</span>
                <span className="block font-display text-2xl font-semibold uppercase tracking-[0.04em]">Green Cup Cafe</span>
                <span className="caps-title mt-1 block text-[9px] text-sage-300">Est. 2026</span>
              </span>
              <span className="ml-auto text-xs text-sage-300">Poster lockup</span>
            </div>
          </div>
        </Section>

        <Section title="Colour" kicker="02" note="Forest carries the brand; paper and ink carry the reading. Green is for actions and highlights — not for large blocks of body text.">
          <SwatchRow title="Brand" swatches={BRAND} />
          <SwatchRow title="Neutrals" swatches={NEUTRALS} />
          <SwatchRow title="Accents & status" swatches={ACCENTS} />
          <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            <Contrast fg="#FFFFFF" bg="#24502A" label="White on Forest 700" ratio="9.3 : 1" />
            <Contrast fg="#1E1B17" bg="#EFE8DE" label="Ink on Paper" ratio="14.1 : 1" />
            <Contrast fg="#F7F2E8" bg="#1F4423" label="Cream on Forest 800" ratio="9.9 : 1" />
          </div>
        </Section>

        <Section title="Typography" kicker="03" note="Fraunces for the voice, Marcellus for letter-spaced section titles (like the printed menu), DM Sans for everything you read quickly.">
          <div className="divide-y divide-line rounded-3xl border border-line bg-card">
            <TypeRow spec="Fraunces 600 · 40/44" sample={<span className="font-display text-[40px] font-semibold leading-[1.1]">Good food, coffee</span>} />
            <TypeRow spec="Fraunces Italic · 28" sample={<span className="font-display text-[28px] italic text-forest-700">&amp; sweet treats</span>} />
            <TypeRow
              spec="Section title · Fraunces Italic 600 · 24 · terracotta, between fine rules"
              sample={
                <span className="flex w-72 items-center gap-3">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-ink/30" />
                  <span className="font-display text-[24px] font-semibold italic text-terracotta">Hot Beverages</span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-ink/30" />
                </span>
              }
            />
            <TypeRow spec="Marcellus caps · 13–19 · +0.32em (labels: “Our Menu”)" sample={<span className="caps-title text-[19px]">Our Menu</span>} />
            <TypeRow spec="Fraunces 500 · 16.5 (menu item)" sample={<span className="font-display text-[16.5px] font-medium">Salted Caramel Coffee</span>} />
            <TypeRow spec="DM Sans 400 · 15 (body)" sample={<span className="text-[15px] text-ink-soft">The counter confirms your final bill when they accept the order.</span>} />
            <TypeRow spec="DM Sans 600 · 12 (chips/labels)" sample={<span className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Order reference</span>} />
          </div>
        </Section>

        <Section title="Components" kicker="04" note="Large touch targets (≥ 44px), rounded-full actions, two-tap confirmation for money and destructive actions.">
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Buttons">
              <div className="flex flex-wrap gap-3">
                <button className="btn-primary">Place order</button>
                <button className="btn-secondary">Browse the menu</button>
                <button className="btn-ghost">Not yet</button>
                <button className="btn-danger">Reject</button>
                <button className="btn-primary" disabled>Disabled</button>
                <ConfirmButton className="btn-secondary" confirmLabel="Tap again" onConfirm={() => undefined}>Two-tap confirm</ConfirmButton>
              </div>
            </Panel>
            <Panel title="Status & labels">
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUSES.map((status) => <OrderStatusBadge key={status} status={status} />)}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <PaymentBadge status="UNPAID" />
                <PaymentBadge status="PARTIALLY_PAID" />
                <PaymentBadge status="PAID" />
                <PaymentBadge status="REFUNDED" />
                <span className="chip bg-sage-100 text-forest-800">Table 4</span>
                <span className="flex items-center gap-1.5 text-sm"><VegMark size={14} /> Veg mark</span>
              </div>
            </Panel>
            <Panel title="Menu row (dotted leader from the printed menu)">
              <ul className="divide-y divide-line/60">
                {[
                  ['Cold Coffee', 6000, false],
                  ['Nutella Shake', 12000, true],
                ].map(([name, price, added]) => (
                  <li key={String(name)} className="flex items-center gap-3 py-3">
                    <div className="flex flex-1 items-end">
                      <span className="flex items-center gap-2"><VegMark size={13} /><span className="font-display text-[16.5px] font-medium">{name}</span></span>
                      <span className="leader" />
                      <span className="font-display text-[16.5px] font-semibold">{formatPaise(Number(price))}</span>
                    </div>
                    {added ? (
                      <QuantityStepper size="sm" value={quantity} onChange={setQuantity} label="Nutella Shake" />
                    ) : (
                      <button className="inline-flex h-8 items-center gap-1 rounded-full border border-green/40 bg-card px-3.5 text-[13px] font-bold uppercase tracking-wide text-green">Add <Plus className="size-3.5" strokeWidth={3} /></button>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Form fields">
              <label className="label" htmlFor="ds-name">Your name <span className="text-ink-faint">(optional)</span></label>
              <input id="ds-name" className="field" placeholder="So we can call you" />
              <label className="label mt-4" htmlFor="ds-note">Note for the kitchen</label>
              <textarea id="ds-note" className="field min-h-20" placeholder="Less spicy, no onion…" />
            </Panel>
            <Panel title="Cart bar">
              <div className="flex items-center gap-3 rounded-2xl bg-green px-4 py-3.5 text-white" style={{ boxShadow: 'var(--shadow-lift)' }}>
                <span className="relative grid size-10 place-items-center rounded-xl bg-white/15">
                  <ShoppingBag className="size-5" />
                  <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-green-deep">3</span>
                </span>
                <span className="flex-1 leading-tight"><span className="block text-[15px] font-semibold">View order</span><span className="block text-xs text-white/80">3 items · ₹205</span></span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button className="btn-secondary"><ReceiptText className="size-4" /> Ask for bill</button>
                <button className="btn-secondary"><BellRing className="size-4" /> Call staff</button>
              </div>
            </Panel>
            <Panel title="Kitchen ticket (dark surface)">
              <div className="rounded-2xl border-2 border-amber-400/70 bg-[#2a2216] p-5 text-[#f3ece2]">
                <div className="flex justify-between"><span className="font-display text-4xl font-semibold">4</span><span className="font-display text-lg">T4-K7Q2</span></div>
                <p className="mt-3 text-xl"><span className="mr-2 font-bold text-amber-300">2×</span>Masala Chai</p>
                <p className="mt-3 rounded-lg bg-amber-300 px-3 py-1.5 font-semibold text-[#2a2216]">⚠ Less sugar</p>
              </div>
            </Panel>
          </div>
        </Section>

        <Section title="Illustration" kicker="05" note="Only the menu’s own line art, in sepia. Use as category headers and item pictures until real photos exist; never recolour to green.">
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
            {ILLUSTRATIONS.map((name) => (
              <figure key={name} className="grid aspect-square place-items-center rounded-2xl border border-line bg-card p-3">
                <img src={asset(`/images/illustrations/${name}.webp`)} alt="" className="max-h-20 w-auto" />
                <figcaption className="mt-1 text-[11px] text-ink-faint">{name}</figcaption>
              </figure>
            ))}
          </div>
        </Section>

        <Section title="Table QR card" kicker="06" note="Printed on 300gsm cream card. Forest logo, letter-spaced table label, black-on-white QR for reliable scanning.">
          <QrCard url={`${window.location.origin}/t/example-token-not-real`} label="Table 4" cafeName="The Green Cup Cafe" />
        </Section>

        <Section title="Voice" kicker="07" note="Warm, short, local. Talk like the person at the counter.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Voice good="“Ready — it will be at your table shortly.”" bad="“Order status updated to READY.”" />
            <Voice good="“We’re not taking orders right now. Please check with the counter.”" bad="“Service unavailable (403).”" />
          </div>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, kicker, note, children }: { title: string; kicker: string; note: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-sm text-sepia">{kicker}</span>
        <h2 className="caps-title text-xl">{title}</h2>
        <p className="w-full max-w-2xl text-sm text-ink-soft">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card p-5">
      <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-ink-faint">{title}</h3>
      {children}
    </div>
  );
}

function SwatchRow({ title, swatches }: { title: string; swatches: Swatch[] }) {
  return (
    <div className="mt-6 first:mt-0">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">{title}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {swatches.map((swatch) => (
          <div key={swatch.token} className="overflow-hidden rounded-2xl border border-line bg-card">
            <div className={`flex h-20 items-end p-2.5 text-xs font-semibold ${swatch.dark ? 'text-white' : 'text-ink'}`} style={{ background: swatch.hex }}>
              {swatch.hex}
            </div>
            <div className="p-2.5">
              <p className="text-sm font-semibold">{swatch.name}</p>
              <p className="font-mono text-[11px] text-ink-faint">{swatch.token}</p>
              <p className="mt-1 text-xs leading-snug text-ink-soft">{swatch.use}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Contrast({ fg, bg, label, ratio }: { fg: string; bg: string; label: string; ratio: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl p-4" style={{ background: bg, color: fg }}>
      <span className="font-display text-3xl font-semibold">Aa</span>
      <span className="leading-tight"><span className="block font-semibold">{label}</span><span className="text-xs opacity-80">{ratio} · WCAG AAA</span></span>
    </div>
  );
}

function TypeRow({ spec, sample }: { spec: string; sample: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-4">
      {sample}
      <span className="font-mono text-xs text-ink-faint">{spec}</span>
    </div>
  );
}

function Voice({ good, bad }: { good: string; bad: string }) {
  return (
    <div className="card p-5 text-sm">
      <p className="text-forest-700"><strong>Say</strong> {good}</p>
      <p className="mt-2 text-danger"><strong>Not</strong> {bad}</p>
    </div>
  );
}
