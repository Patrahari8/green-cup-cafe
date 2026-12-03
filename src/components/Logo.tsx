import { asset } from '@/utils/asset';

export type LogoTone = 'forest' | 'cream' | 'classic';

const SOURCES: Record<LogoTone, string> = {
  /** Forest engraving on a cream disc — default on paper/light surfaces. */
  forest: '/images/logo/logo-forest.webp',
  /** Cream engraving on a forest disc — for green or dark surfaces. */
  cream: '/images/logo/logo-cream.webp',
  /** The original grey engraving from the printed menu. */
  classic: '/images/logo/logo-classic.webp',
};

interface LogoProps {
  size?: number;
  tone?: LogoTone;
  className?: string;
}

/** The cafe's engraved badge (from the printed menu), recoloured to the brand palette. */
export function Logo({ size = 96, tone = 'forest', className = '' }: LogoProps) {
  return (
    <img
      src={asset(SOURCES[tone])}
      width={size}
      height={size}
      alt="The Green Cup Cafe"
      className={`select-none object-contain ${className}`}
      draggable={false}
    />
  );
}
