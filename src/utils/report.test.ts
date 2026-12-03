import { describe, expect, it } from 'vitest';
import { buildReport, toCsv } from './report';
import type { Order, Payment } from '@/types/models';

const order = (overrides: Partial<Order>): Order => ({
  id: 'o', orderRef: 'T1-AAAA', tableId: 't1', tableToken: 'x', tableNumber: 1, tableSessionId: 's',
  customerUid: 'c', customerName: '', customerNote: '', items: [], status: 'SERVED', paymentStatus: 'UNPAID',
  open: true, verifiedItems: [], verifiedSubtotalPaise: 0, verifiedTaxPaise: 0, verifiedTotalPaise: 0,
  paidPaise: 0, currency: 'INR', rejectReason: null, ...overrides,
});

const payment = (overrides: Partial<Payment>): Payment => ({
  id: 'p', orderId: 'o', tableId: 't1', amountPaise: 0, method: 'CASH', status: 'RECEIVED', receivedBy: 'r', referenceNote: '',
  ...overrides,
});

describe('buildReport', () => {
  it('counts only verified orders that went ahead, and separates value from cash collected', () => {
    const report = buildReport(
      [
        order({ id: 'a', verifiedTotalPaise: 10000, paidPaise: 10000, verifiedItems: [{ itemId: 'nachos', name: 'Nachos', quantity: 1, unitPricePaise: 10000, options: [], lineTotalPaise: 10000 }] }),
        order({ id: 'b', verifiedTotalPaise: 6000, paidPaise: 2000, status: 'READY' }),
        order({ id: 'c', status: 'REJECTED', verifiedTotalPaise: null }),
        order({ id: 'd', status: 'CANCELLED', verifiedTotalPaise: 5000 }),
        order({ id: 'e', status: 'PLACED', verifiedTotalPaise: null }),
      ],
      [
        payment({ amountPaise: 10000, method: 'UPI' }),
        payment({ amountPaise: 2000, method: 'CASH' }),
        payment({ amountPaise: 1500, method: 'CARD' }),
        payment({ amountPaise: 1500, method: 'CARD', status: 'REFUNDED' }),
      ],
    );
    expect(report.totalOrders).toBe(5);
    expect(report.acceptedOrders).toBe(2);
    expect(report.rejectedOrders).toBe(1);
    expect(report.cancelledOrders).toBe(1);
    expect(report.pendingOrders).toBe(1);
    expect(report.grossSalesPaise).toBe(16000);
    expect(report.outstandingPaise).toBe(4000);
    expect(report.collectedPaise).toBe(12000);
    expect(report.byMethod).toEqual({ CASH: 2000, UPI: 10000, CARD: 0 });
    expect(report.items).toEqual([{ itemId: 'nachos', name: 'Nachos', quantity: 1, salesPaise: 10000 }]);
  });
});

describe('toCsv', () => {
  it('quotes and neutralises formula-like cells', () => {
    expect(toCsv([['a,b', '=SUM(A1)', 3]])).toBe('"a,b",\'=SUM(A1),3');
  });
});
