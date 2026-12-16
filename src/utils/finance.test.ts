import { describe, expect, it } from 'vitest';
import {
  calculateFinancialSummary,
  computeEqualSplit,
  formatINR,
} from './finance';
import type { Member, Settlement, Transaction } from '../types';

const MEMBERS: Member[] = [
  { MemberID: 'M1', Name: 'Aarav', Role: 'Admin' },
  { MemberID: 'M2', Name: 'Diya', Role: 'Viewer' },
  { MemberID: 'M3', Name: 'Rohan', Role: 'Viewer' },
];

const makeTx = (overrides: Partial<Transaction>): Transaction => ({
  ID: 'TX-1',
  Date: '2026-12-10',
  Title: 'AWS Hosting',
  Category: 'Hosting/Cloud',
  Type: 'Expense',
  TotalAmount: 3000,
  PaidBy: 'Aarav',
  SplitMode: 'Equal',
  ShareM1: 1000,
  ShareM2: 1000,
  ShareM3: 1000,
  ReceiptURL: '',
  Status: 'Active',
  Notes: '',
  CreatedAt: '2026-12-10T10:00:00Z',
  UpdatedAt: '2026-12-10T10:00:00Z',
  ...overrides,
});

describe('calculateFinancialSummary', () => {
  it('computes all-time and current-month spend, ignoring cancelled rows', () => {
    const txs: Transaction[] = [
      makeTx({ ID: 'TX-1', Date: '2026-12-05', TotalAmount: 3000 }),
      makeTx({
        ID: 'TX-2',
        Date: '2026-11-20',
        TotalAmount: 1500,
        ShareM1: 500,
        ShareM2: 500,
        ShareM3: 500,
      }),
      makeTx({
        ID: 'TX-3',
        Date: '2026-12-12',
        TotalAmount: 9000,
        Status: 'Cancelled',
      }),
      makeTx({
        ID: 'TX-4',
        Date: '2026-12-15',
        Type: 'Income',
        TotalAmount: 50000,
      }),
    ];

    const summary = calculateFinancialSummary(
      MEMBERS,
      txs,
      [],
      new Date('2026-12-16T00:00:00Z')
    );

    expect(summary.totalSpendAllTime).toBe(4500);
    expect(summary.totalSpendCurrentMonth).toBe(3000);
    expect(summary.totalIncomeAllTime).toBe(50000);
    expect(summary.memberBalances[0].netBalance).toBe(3000); // Paid 4500, Share 1500
    expect(summary.memberBalances[1].netBalance).toBe(-1500);
    expect(summary.memberBalances[2].netBalance).toBe(-1500);
    expect(summary.suggestedTransfers).toHaveLength(2);
    expect(summary.pendingSettlementsTotal).toBe(3000);
  });

  it('reduces net balances when active settlements are recorded', () => {
    const txs: Transaction[] = [
      makeTx({ ID: 'TX-1', PaidBy: 'Aarav', TotalAmount: 3000 }),
    ];
    const settlements: Settlement[] = [
      {
        ID: 'STL-1',
        Date: '2026-12-11',
        FromMember: 'Diya',
        ToMember: 'Aarav',
        Amount: 1000,
        PaymentMode: 'UPI',
        ProofURL: '',
        Status: 'Active',
        Notes: '',
        CreatedAt: '2026-12-11T10:00:00Z',
      },
      {
        ID: 'STL-2',
        Date: '2026-12-12',
        FromMember: 'Rohan',
        ToMember: 'Aarav',
        Amount: 1000,
        PaymentMode: 'UPI',
        ProofURL: '',
        Status: 'Cancelled',
        Notes: '',
        CreatedAt: '2026-12-12T10:00:00Z',
      },
    ];

    const summary = calculateFinancialSummary(MEMBERS, txs, settlements);
    expect(summary.memberBalances[0].netBalance).toBe(1000); // Aarav still owed 1000 by Rohan
    expect(summary.memberBalances[1].netBalance).toBe(0); // Diya settled
    expect(summary.memberBalances[2].netBalance).toBe(-1000); // Rohan owes 1000
    expect(summary.suggestedTransfers).toEqual([
      { from: MEMBERS[2], to: MEMBERS[0], amount: 1000 },
    ]);
  });

  it('formats INR with en-IN grouping and splits equally with exact sum', () => {
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(-1500)).toBe('-₹1,500');
    expect(formatINR(1500, true)).toBe('+₹1,500');
    const [a, b, c] = computeEqualSplit(100);
    expect(a + b + c).toBe(100);
  });
});
