import { Link } from 'react-router';
import { Instagram, MapPin, MessageCircle, Phone, QrCode } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useSettings } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { IS_STATIC } from '@/utils/appMode';
import { asset } from '@/utils/asset';

export function LandingPage() {
  const settings = useSettings();
  const table = useCartStore((state) => state.table);

  return (
    <div>
      {/* Forest hero — echoes the "The GREEN CUP CAFE · EST. 2026" opening poster. */}
      <section className="relative overflow-hidden bg-forest-800 px-6 pb-14 pt-10 text-center text-cream">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: 'radial-gradient(120% 70% at 50% 0%, var(--color-forest-600) 0%, transparent 60%)' }}
        />
        <div className="relative">
          <p className="font-display text-lg italic text-sage-200">The</p>
          <h1 className="font-display text-[34px] font-semibold uppercase leading-none tracking-[0.04em]">Green Cup Cafe</h1>
          <p className="caps-title mt-2 text-[10px] text-sage-300">Est. 2026 · Sambalpur</p>
          <Logo tone="cream" size={188} className="mx-auto mt-7 drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)]" />
          <p className="mt-7 font-display text-[22px] leading-snug">
            A little corner of <span className="italic text-sage-200">happiness</span>
          </p>
          <p className="mt-1 text-sm text-sage-200/90">Good food · Coffee · Sweet treats</p>
        </div>
        {/* Scalloped paper edge into the content below */}
        <svg aria-hidden viewBox="0 0 400 18" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[18px] w-full text-paper">
          <path fill="currentColor" d="M0 18V9c25 0 25-9 50-9s25 9 50 9 25-9 50-9 25 9 50 9 25-9 50-9 25 9 50 9 25-9 50-9 25 9 50 9v9z" />
        </svg>
      </section>

      <section className="relative overflow-hidden px-6 pb-10 pt-6">
        <img src={asset('/images/illustrations/flowers.webp')} alt="" className="pointer-events-none absolute bottom-0 right-0 w-32 opacity-60" />
        {IS_STATIC ? (
          // One QR for the whole cafe: order by name, sent to the counter on WhatsApp.
          <div className="card relative mx-auto max-w-sm p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage-100 text-forest-800">
                <MessageCircle className="size-6" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold">Order from your phone</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  Pick what you’d like, add your name, and send the order to the counter on WhatsApp. We’ll call your name when it’s ready.
                </p>
              </div>
            </div>
            <Link to="/menu" className="btn-primary mt-4 w-full text-base">Open the menu</Link>
          </div>
        ) : table ? (
          <div className="card relative mx-auto max-w-sm p-5 text-center">
            <p className="caps-title text-[11px] text-ink-faint">You’re seated at</p>
            <p className="mt-1 font-display text-3xl font-semibold text-forest-800">{table.label}</p>
            <Link to="/menu" className="btn-primary mt-5 w-full text-base">Open the menu</Link>
          </div>
        ) : (
          <div className="card relative mx-auto max-w-sm p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage-100 text-forest-800">
                <QrCode className="size-6" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold">Scan the QR on your table</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  Each table has its own code. Scan it with your phone camera to order — no app or sign-up needed.
                </p>
              </div>
            </div>
            <Link to="/menu" className="btn-secondary mt-4 w-full">Just browse the menu</Link>
          </div>
        )}

        <ul className="relative mx-auto mt-8 max-w-sm space-y-2.5 text-sm text-ink-soft">
          <li className="flex items-center gap-2.5"><MapPin className="size-4 shrink-0 text-sepia" />{settings.address}</li>
          {settings.phone && (
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 text-sepia" />
              <a href={`tel:${settings.phone}`} className="underline-offset-2 hover:underline">{settings.phone}</a>
            </li>
          )}
          {settings.instagram && (
            <li className="flex items-center gap-2.5">
              <Instagram className="size-4 text-sepia" />
              <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
                @{settings.instagram}
              </a>
            </li>
          )}
        </ul>
        <p className="caps-title relative mt-10 text-center text-[10px] text-ink-faint">Crafted for your perfect food experience</p>
      </section>
    </div>
  );
}
