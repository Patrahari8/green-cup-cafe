import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/store/toastStore';

export function Toaster() {
  const { message, tone } = useToast();
  if (!message) return null;
  const Icon = tone === 'success' ? CheckCircle2 : AlertTriangle;
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4" role="status" aria-live="polite">
      <div className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg ${tone === 'success' ? 'bg-green-deep' : 'bg-danger'}`}>
        <Icon className="size-4" />
        {message}
      </div>
    </div>
  );
}
