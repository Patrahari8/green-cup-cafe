import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import { useMenu } from '@/app/contexts';
import { useCartStore } from '@/store/cartStore';
import { formatPaise } from '@/utils/money';
import { EmptyState } from '@/components/EmptyState';
import { CAFE_WHATSAPP, STATIC_SETTINGS } from '@/data/staticMenu';
import { estimateCart } from '@/features/cart/estimate';
import { buildOrderMessage, whatsappLink } from './whatsapp';

/**
 * Static checkout: hands the order to WhatsApp with a pre-filled message to the
 * cafe. Nothing is stored anywhere — the cafe confirms on WhatsApp.
 */
export function WhatsAppCheckout() {
  const navigate = useNavigate();
  const { lookup } = useMenu();
  const { lines, table, customerName, customerNote, setCustomerName, setCustomerNote, completeCheckout } = useCartStore();
  const [sent, setSent] = useState(false);

  if (sent)
    return (
      <div className="px-6 pt-14 text-center">
        <CheckCircle2 className="mx-auto size-14 text-green" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Order sent on WhatsApp?</h1>
        <p className="mt-2 text-ink-soft">
          Once you press <strong>Send</strong> in WhatsApp, the counter will confirm your order there. Pay at the counter — cash, UPI or card.
        </p>
        <button type="button" className="btn-primary mt-8 w-full" onClick={() => { completeCheckout(); navigate('/menu'); }}>
          Done — start a new order
        </button>
        <button type="button" className="btn-ghost mt-2 w-full" onClick={() => setSent(false)}>
          WhatsApp didn’t open? Try again
        </button>
      </div>
    );

  if (lines.length === 0 || !lookup)
    return <EmptyState title="Nothing to order yet" action={<Link to="/menu" className="btn-primary">Back to menu</Link>} />;

  const { priced, totalPaise } = estimateCart(lines, lookup);
  const { text } = buildOrderMessage({ tableLabel: table?.label ?? null, customerName, customerNote, lines }, lookup);

  return (
    <div className="px-4 pt-4">
      <button type="button" onClick={() => navigate('/cart')} className="btn-ghost -ml-3 min-h-0 py-2 text-sm">
        <ArrowLeft className="size-4" /> Back
      </button>
      <h1 className="mt-1 font-display text-[28px] font-semibold">Confirm order</h1>
      <p className="text-sm text-ink-soft">{table ? `${table.label} · ` : ''}sent to the cafe on WhatsApp</p>

      <div className="card mt-5 p-4">
        <ul className="space-y-2 text-[15px]">
          {priced.map(({ line, item, lineTotal }) => (
            <li key={line.key} className="flex items-end">
              <span className="font-semibold tabular-nums text-green-deep">{line.quantity}×</span>
              <span className="ml-2">{item?.name}</span>
              <span className="leader" aria-hidden />
              <span className="tabular-nums">{formatPaise(lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-baseline justify-between border-t border-line/70 pt-3">
          <span className="font-semibold">Total</span>
          <span className="font-display text-xl font-semibold tabular-nums">{formatPaise(totalPaise)}</span>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="name" className="label">Your name <span className="text-ink-faint">(optional)</span></label>
          <input id="name" className="field" maxLength={40} autoComplete="given-name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="So we can call you" />
        </div>
        <div>
          <label htmlFor="note" className="label">Note for the kitchen <span className="text-ink-faint">(optional)</span></label>
          <textarea id="note" className="field min-h-24 resize-none" maxLength={300} value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} placeholder="Less spicy, no onion, extra hot…" />
        </div>
        {!table && (
          <p className="rounded-xl bg-amber-tint px-3 py-2.5 text-sm text-amber">
            Tip: scan the QR on your table so the cafe knows where to bring your order.
          </p>
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-ink-faint">
        WhatsApp opens with your order typed in — just press Send. Prices are as per the menu; you pay at the counter.
      </p>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur safe-bottom">
        <a
          href={whatsappLink(CAFE_WHATSAPP, text)}
          target="_blank"
          rel="noreferrer"
          onClick={() => setSent(true)}
          className="btn-primary w-full bg-[#1f7a43] text-base hover:bg-[#186236]"
        >
          <MessageCircle className="size-5" /> Send order on WhatsApp · {formatPaise(totalPaise)}
        </a>
        <a href={`tel:${STATIC_SETTINGS.phone}`} className="btn-ghost mt-1 w-full text-sm">
          <Phone className="size-4" /> Or call {STATIC_SETTINGS.phone}
        </a>
      </div>
    </div>
  );
}
