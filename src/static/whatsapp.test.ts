import { describe, expect, it } from 'vitest';
import { buildStaticMenu } from '@/data/staticMenu';
import { buildMenuLookup } from '@/utils/pricing';
import { buildOrderMessage, whatsappLink } from './whatsapp';

const lookup = buildMenuLookup(buildStaticMenu());

describe('WhatsApp order message', () => {
  it('lists items with menu prices, table, name, note and total', () => {
    const { text, totalPaise } = buildOrderMessage(
      {
        orderRef: 'GC-K7Q2',
        customerName: ' Asha ',
        customerNote: 'Less sugar',
        lines: [
          { key: 'cappuccino', itemId: 'cappuccino', optionIds: [], quantity: 2 },
          { key: 'masala-chai', itemId: 'masala-chai', optionIds: [], quantity: 1 },
        ],
      },
      lookup,
    );
    expect(totalPaise).toBe(12500);
    expect(text).toContain('🧾 Order GC-K7Q2');
    expect(text).toContain('👤 Name: Asha');
    expect(text).not.toContain('Table');
    expect(text).toContain('• 2 × Cappuccino — ₹100');
    expect(text).toContain('• 1 × Masala Chai — ₹25');
    expect(text).toContain('Total (as per menu): ₹125');
    expect(text).toContain('📝 Note: Less sugar');
  });

  it('skips unknown items and a blank note', () => {
    const { text, totalPaise } = buildOrderMessage(
      { orderRef: 'GC-AAAA', customerName: 'Ravi', customerNote: '  ', lines: [{ key: 'x', itemId: 'gone', optionIds: [], quantity: 1 }] },
      lookup,
    );
    expect(totalPaise).toBe(0);
    expect(text).not.toContain('Note:');
  });

  it('encodes the text into a wa.me link', () => {
    expect(whatsappLink('919437218856', 'Hi & bye')).toBe('https://wa.me/919437218856?text=Hi%20%26%20bye');
  });

  it('serves every item from the printed menu', () => {
    expect(buildStaticMenu().items).toHaveLength(72);
  });
});
