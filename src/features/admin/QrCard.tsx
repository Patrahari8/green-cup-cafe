import { useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { qrSvg } from './qr';

/** Printable table card: cafe name, table label, QR and instruction. */
export function QrCard({ url, label, cafeName }: { url: string; label: string; cafeName: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    void qrSvg(url).then(setSvg);
  }, [url]);

  return (
    <div className="flex w-[300px] flex-col items-center rounded-[28px] border-2 border-ink/80 bg-[#efe8de] px-6 pb-6 pt-5 text-center text-ink [break-inside:avoid] print:shadow-none">
      <Logo size={86} />
      <p className="mt-1 font-display text-[15px] italic">{cafeName}</p>
      <p className="caps-title mt-3 text-[22px]">{label}</p>
      <div className="mt-3 rounded-2xl bg-white p-3" dangerouslySetInnerHTML={{ __html: svg }} style={{ width: 200, height: 200 }} aria-label={`QR code for ${label}`} />
      <p className="mt-3 text-sm font-semibold">Scan to view menu and order</p>
      <p className="text-[11px] text-ink-soft">Pay at the counter · Cash · UPI · Card</p>
    </div>
  );
}
