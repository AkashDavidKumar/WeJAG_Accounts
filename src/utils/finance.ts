import type {
  FinancialSummary,
  Member,
  MemberBalance,
  Settlement,
  Transaction,
  TransferSuggestion,
} from '../types';

const EPSILON = 0.01;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function matchesMember(value: string, member: Member): boolean {
  const normalized = (value || '').trim().toLowerCase();
  return (
    normalized === member.Name.trim().toLowerCase() ||
    normalized === member.MemberID.trim().toLowerCase()
  );
}

function getMemberShareForTx(tx: Transaction, memberIndex: number, member: Member): number {
  const id = member.MemberID.trim().toUpperCase();
  if (id === 'M1' || memberIndex === 0) return Number(tx.ShareM1) || 0;
  if (id === 'M2' || memberIndex === 1) return Number(tx.ShareM2) || 0;
  if (id === 'M3' || memberIndex === 2) return Number(tx.ShareM3) || 0;
  return 0;
}

/**
 * Pure financial summary calculator.
 * Processes only records with Status === 'Active'.
 */
export function calculateFinancialSummary(
  members: Member[],
  transactions: Transaction[],
  settlements: Settlement[],
  referenceDate: Date = new Date()
): FinancialSummary {
  const activeTx = transactions.filter((t) => t.Status === 'Active');
  const activeExpenses = activeTx.filter((t) => t.Type === 'Expense');
  const activeSettlements = settlements.filter((s) => s.Status === 'Active');

  const currentYearMonth = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, '0')}`;

  const totalSpendAllTime = round2(
    activeExpenses.reduce((sum, t) => sum + (Number(t.TotalAmount) || 0), 0)
  );

  const totalSpendCurrentMonth = round2(
    activeExpenses
      .filter((t) => (t.Date || '').startsWith(currentYearMonth))
      .reduce((sum, t) => sum + (Number(t.TotalAmount) || 0), 0)
  );

  const totalIncomeAllTime = round2(
    activeTx
      .filter((t) => t.Type === 'Income')
      .reduce((sum, t) => sum + (Number(t.TotalAmount) || 0), 0)
  );

  const totalCapitalAllTime = round2(
    activeTx
      .filter((t) => t.Type === 'Capital Contribution')
      .reduce((sum, t) => sum + (Number(t.TotalAmount) || 0), 0)
  );

  const memberBalances: MemberBalance[] = members.map((member, index) => {
    const totalPaid = round2(
      activeExpenses
        .filter((t) => matchesMember(t.PaidBy, member))
        .reduce((sum, t) => sum + (Number(t.TotalAmount) || 0), 0)
    );

    const totalShare = round2(
      activeExpenses.reduce(
        (sum, t) => sum + getMemberShareForTx(t, index, member),
        0
      )
    );

    const settlementsSent = round2(
      activeSettlements
        .filter((s) => matchesMember(s.FromMember, member))
        .reduce((sum, s) => sum + (Number(s.Amount) || 0), 0)
    );

    const settlementsReceived = round2(
      activeSettlements
        .filter((s) => matchesMember(s.ToMember, member))
        .reduce((sum, s) => sum + (Number(s.Amount) || 0), 0)
    );

    const rawNet = totalPaid + settlementsSent - (totalShare + settlementsReceived);
    const netBalance = Math.abs(rawNet) < EPSILON ? 0 : round2(rawNet);

    return {
      member,
      totalPaid,
      totalShare,
      settlementsSent,
      settlementsReceived,
      netBalance,
    };
  });

  const suggestedTransfers = computeMinimumTransfers(memberBalances);
  const pendingSettlementsTotal = round2(
    suggestedTransfers.reduce((sum, tr) => sum + tr.amount, 0)
  );

  return {
    totalSpendAllTime,
    totalSpendCurrentMonth,
    totalIncomeAllTime,
    totalCapitalAllTime,
    pendingSettlementsTotal,
    memberBalances,
    suggestedTransfers,
  };
}

/**
 * Computes the minimum set of transfers needed to settle all member balances to zero.
 */
export function computeMinimumTransfers(
  balances: MemberBalance[]
): TransferSuggestion[] {
  const debtors = balances
    .filter((b) => b.netBalance < -EPSILON)
    .map((b) => ({ member: b.member, amount: Math.abs(b.netBalance) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.netBalance > EPSILON)
    .map((b) => ({ member: b.member, amount: b.netBalance }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: TransferSuggestion[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmount = round2(Math.min(debtor.amount, creditor.amount));

    if (transferAmount >= EPSILON) {
      transfers.push({
        from: debtor.member,
        to: creditor.member,
        amount: transferAmount,
      });
    }

    debtor.amount = round2(debtor.amount - transferAmount);
    creditor.amount = round2(creditor.amount - transferAmount);

    if (debtor.amount < EPSILON) i++;
    if (creditor.amount < EPSILON) j++;
  }

  return transfers;
}

/**
 * Formats a number in Indian Rupee (INR) with en-IN numbering.
 */
export function formatINR(amount: number, showSign = false): string {
  const absFormatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  if (Math.abs(amount) < EPSILON) {
    return '₹0';
  }
  if (amount < 0) {
    return `-${absFormatted}`;
  }
  return showSign ? `+${absFormatted}` : absFormatted;
}

/**
 * Splits a total amount equally across 3 members, keeping exact sum.
 */
export function computeEqualSplit(totalAmount: number): [number, number, number] {
  const clean = Math.max(0, Number(totalAmount) || 0);
  const base = Math.round((clean / 3) * 100) / 100;
  const third = round2(clean - base * 2);
  return [base, base, third];
}
