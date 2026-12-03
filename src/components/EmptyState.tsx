import type { ReactNode } from 'react';
import { asset } from '@/utils/asset';

interface EmptyStateProps {
  illustration?: string;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  tone?: 'neutral' | 'error';
}

export function EmptyState({ illustration, title, body, action, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-10 text-center">
      {illustration && <img src={asset(illustration)} alt="" className="mb-5 h-28 w-auto opacity-90" />}
      <h2 className={`font-display text-xl font-semibold ${tone === 'error' ? 'text-danger' : 'text-ink'}`}>{title}</h2>
      {body && <div className="mt-2 text-[15px] leading-relaxed text-ink-soft">{body}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
