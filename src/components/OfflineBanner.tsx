import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div role="status" className="no-print sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber px-4 py-2 text-sm font-medium text-white">
      <WifiOff className="size-4" />
      You're offline — we'll reconnect automatically.
    </div>
  );
}
