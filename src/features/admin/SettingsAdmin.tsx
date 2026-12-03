import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSettings } from '@/app/contexts';
import { saveSettings } from '@/services/adminService';
import { useToast } from '@/store/toastStore';

const schema = z.object({
  cafeName: z.string().trim().min(2).max(60),
  address: z.string().trim().max(160),
  phone: z.string().trim().max(20),
  instagram: z.string().trim().max(40),
  acceptingOrders: z.boolean(),
  taxEnabled: z.boolean(),
  taxPercent: z.coerce.number().min(0).max(28),
});
type SettingsValues = z.input<typeof schema>;

export function SettingsAdmin() {
  const settings = useSettings();
  const showToast = useToast((s) => s.show);
  const { register, handleSubmit, watch, formState } = useForm<SettingsValues>({
    resolver: zodResolver(schema),
    values: { ...settings, taxPercent: settings.taxRateBasisPoints / 100 },
  });
  const taxEnabled = watch('taxEnabled');

  const submit = handleSubmit(async (values) => {
    try {
      const parsed = schema.parse(values);
      await saveSettings({
        cafeName: parsed.cafeName,
        address: parsed.address,
        phone: parsed.phone,
        instagram: parsed.instagram.replace(/^@/, ''),
        acceptingOrders: parsed.acceptingOrders,
        taxEnabled: parsed.taxEnabled,
        taxRateBasisPoints: Math.round(parsed.taxPercent * 100),
        currency: 'INR',
      });
      showToast('Settings saved');
    } catch {
      showToast('Save failed', 'error');
    }
  });

  return (
    <form onSubmit={submit} className="card grid max-w-2xl gap-4 p-6 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="cafeName">Cafe name</label>
        <input id="cafeName" className="field" {...register('cafeName')} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="address">Address</label>
        <input id="address" className="field" {...register('address')} />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone</label>
        <input id="phone" className="field" {...register('phone')} />
      </div>
      <div>
        <label className="label" htmlFor="instagram">Instagram handle</label>
        <input id="instagram" className="field" {...register('instagram')} />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" {...register('acceptingOrders')} /> Accepting QR orders now
        <span className="text-ink-faint">(turn off at closing time)</span>
      </label>
      <div className="rounded-xl border border-line p-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" {...register('taxEnabled')} /> Add tax to bills</label>
        <p className="mt-1 text-xs text-ink-faint">Off by default — the printed menu prices don’t mention tax. Confirm the rate with your accountant before enabling.</p>
        {taxEnabled && (
          <div className="mt-3 w-40">
            <label className="label" htmlFor="taxPercent">Tax rate (%)</label>
            <input id="taxPercent" type="number" step="0.01" className="field" {...register('taxPercent')} />
          </div>
        )}
      </div>
      <button className="btn-primary sm:col-span-2" disabled={formState.isSubmitting}>Save settings</button>
    </form>
  );
}
