import { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { qrSvg } from '@/features/admin/qr';

/**
 * The single counter/wall poster: cream arch on forest, after the owner's
 * "Garden Arch" reference. Every size is in container units (cqw), so the same
 * layout scales from the 420px screen preview to a full A5 print.
 * QR modules are forest-800 on cream (9.4:1), easy for phone cameras.
 */
export function QrPoster({ url }: { url: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    void qrSvg(url, { dark: '#1f4423', light: '#f7f2e8' }).then(setSvg);
  }, [url]);

  return (
    <div className="qr-poster @container w-full max-w-[420px] [break-inside:avoid]">
      <div className="flex aspect-[148/210] flex-col bg-forest-800 p-[6.5cqw]">
        <div className="flex flex-1 flex-col items-center rounded-b-[5cqw] rounded-t-[999px] bg-cream px-[7cqw] pb-[5cqw] pt-[10cqw] text-center">
          <div className="w-[19cqw]">
            <Logo tone="forest" size={160} className="h-auto w-full" />
          </div>
          <p className="mt-[1.6cqw] font-display text-[3.3cqw] italic leading-snug text-forest-700">
            Crafted for your perfect food experience
          </p>

          <h2 className="mt-[3cqw] font-display text-[8.4cqw] font-bold leading-[0.98] tracking-tight">
            <span className="block text-terracotta">Hungry?</span>
            <span className="block text-terracotta">Thirsty?</span>
            <span className="block text-forest-800">Both?</span>
          </h2>

          <p className="caps-title mt-[4cqw] text-[3.4cqw] text-forest-800">Our Menu</p>
          <div
            className="mt-[2cqw] w-[50cqw] rounded-[4cqw] bg-[#f7f2e8] p-[2.4cqw] ring-1 ring-forest-800/15 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
            role="img"
            aria-label="QR code: scan to open the menu"
            dangerouslySetInnerHTML={{ __html: svg }}
          />

          <p className="mt-[3.4cqw] flex items-center gap-[2cqw] whitespace-nowrap text-[2.9cqw] font-semibold uppercase tracking-[0.22em] text-forest-800">
            <Leaf className="size-[3.4cqw] -scale-x-100" /> Scan · Choose · Order <Leaf className="size-[3.4cqw]" />
          </p>
          <p className="mt-[1cqw] text-[3cqw] text-ink-soft">Scan, choose and order in one tap</p>

          <div className="mt-auto w-full pt-[3.5cqw]">
            <div className="border-t border-line pt-[2.4cqw] text-[2.8cqw] text-ink-soft">Pay at the counter · Cash · UPI · Card</div>
          </div>
        </div>
      </div>
    </div>
  );
}
