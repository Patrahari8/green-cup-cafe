import { useState } from 'react';
import { Link } from 'react-router';
import { BellRing, CheckCircle2, ReceiptText, Loader2 } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { requestAssistance, requestBill } from '@/services/customerService';
import { EmptyState } from '@/components/EmptyState';

type Phase = 'idle' | 'sending' | 'sent' | 'error';

function NoTable() {
  return <EmptyState title="Scan your table QR first" body="Requests go to the counter for your table." action={<Link to="/" className="btn-secondary">Home</Link>} />;
}

function Sent({ title, body }: { title: string; body: string }) {
  return (
    <div className="px-6 pt-14 text-center">
      <CheckCircle2 className="mx-auto size-14 text-green" />
      <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-ink-soft">{body}</p>
      <Link to="/menu" className="btn-secondary mt-8">Back to menu</Link>
    </div>
  );
}

export function RequestBillPage() {
  const table = useCartStore((state) => state.table);
  const customerName = useCartStore((state) => state.customerName);
  const [phase, setPhase] = useState<Phase>('idle');
  if (!table) return <NoTable />;
  if (phase === 'sent') return <Sent title="Bill requested" body="Someone from the counter will bring your bill shortly." />;

  return (
    <div className="px-6 pt-10 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-green-tint text-green-deep"><ReceiptText className="size-8" /></span>
      <h1 className="mt-5 font-display text-[26px] font-semibold">Ready for the bill?</h1>
      <p className="mt-2 text-ink-soft">We’ll let the counter know{customerName.trim() ? `, ${customerName.trim()},` : ''} you’d like to pay. Pay by cash, UPI or card.</p>
      {phase === 'error' && <p role="alert" className="mt-4 rounded-xl bg-danger-tint px-3 py-2 text-sm text-danger">Couldn’t send. Please try again or wave at the counter.</p>}
      <button
        type="button"
        className="btn-primary mt-8 w-full"
        disabled={phase === 'sending'}
        onClick={async () => {
          setPhase('sending');
          try {
            await requestBill(table, customerName);
            setPhase('sent');
          } catch {
            setPhase('error');
          }
        }}
      >
        {phase === 'sending' ? <Loader2 className="size-5 animate-spin" /> : 'Request the bill'}
      </button>
      <Link to="/menu" className="btn-ghost mt-2 w-full">Not yet</Link>
    </div>
  );
}

const QUICK_MESSAGES = ['Water please', 'Extra napkins', 'Cutlery', 'Clean the table'];

export function RequestHelpPage() {
  const table = useCartStore((state) => state.table);
  const customerName = useCartStore((state) => state.customerName);
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  if (!table) return <NoTable />;
  if (phase === 'sent') return <Sent title="Staff notified" body="Someone will be with you in a moment." />;

  return (
    <div className="px-5 pt-8">
      <span className="grid size-14 place-items-center rounded-2xl bg-green-tint text-green-deep"><BellRing className="size-7" /></span>
      <h1 className="mt-4 font-display text-[26px] font-semibold">Call staff</h1>
      <p className="mt-1 text-ink-soft">Tell us what you need — we’ll come to you.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {QUICK_MESSAGES.map((quick) => (
          <button key={quick} type="button" onClick={() => setMessage(quick)} className={`rounded-full border px-3.5 py-2 text-sm font-medium ${message === quick ? 'border-green bg-green-tint text-green-deep' : 'border-line bg-card text-ink-soft'}`}>
            {quick}
          </button>
        ))}
      </div>
      <label htmlFor="help" className="label mt-5">Message <span className="text-ink-faint">(optional)</span></label>
      <textarea id="help" className="field min-h-24 resize-none" maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Anything else?" />
      {phase === 'error' && <p role="alert" className="mt-4 rounded-xl bg-danger-tint px-3 py-2 text-sm text-danger">Couldn’t send. Please try again.</p>}
      <button
        type="button"
        className="btn-primary mt-6 w-full"
        disabled={phase === 'sending'}
        onClick={async () => {
          setPhase('sending');
          try {
            await requestAssistance(table, customerName, message);
            setPhase('sent');
          } catch {
            setPhase('error');
          }
        }}
      >
        {phase === 'sending' ? <Loader2 className="size-5 animate-spin" /> : 'Call staff'}
      </button>
    </div>
  );
}
