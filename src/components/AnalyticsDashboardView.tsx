import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  PieChart,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  FinancialSummary,
  MemberRole,
  Settlement,
  Transaction,
} from '../types';
import { formatINR } from '../utils/finance';

interface AnalyticsDashboardViewProps {
  transactions: Transaction[];
  settlements: Settlement[];
  summary: FinancialSummary;
  role: MemberRole;
  onOpenAddTransaction: () => void;
  onNavigate: (tab: 'overview' | 'transactions' | 'settlements') => void;
}

const CATEGORY_COLORS = [
  'bg-[#63D4AB]',
  'bg-[#9ED9C5]',
  'bg-[#F2D379]',
  'bg-[#EC9793]',
  'bg-[#8E938D]',
  'bg-[#4FA88B]',
  'bg-[#B8B5AC]',
  'bg-[#3A3C38]',
];

export function AnalyticsDashboardView({
  transactions,
  settlements,
  summary,
  role,
  onOpenAddTransaction,
  onNavigate,
}: AnalyticsDashboardViewProps) {
  const isAdmin = role === 'Admin';

  const activeTx = useMemo(
    () => transactions.filter((t) => t.Status === 'Active'),
    [transactions]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    activeTx
      .filter((t) => t.Type === 'Expense')
      .forEach((t) => {
        const cat = (t.Category || 'Misc').trim();
        map.set(cat, (map.get(cat) || 0) + (Number(t.TotalAmount) || 0));
      });

    const entries = Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const total = entries.reduce((sum, e) => sum + e.amount, 0) || 1;
    return entries.map((e, idx) => ({
      ...e,
      pct: Math.round((e.amount / total) * 100),
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
    }));
  }, [activeTx]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { expense: number; income: number }>();
    activeTx.forEach((t) => {
      const month = (t.Date || '').slice(0, 7);
      if (!month) return;
      const cur = map.get(month) || { expense: 0, income: 0 };
      if (t.Type === 'Expense') cur.expense += Number(t.TotalAmount) || 0;
      if (t.Type === 'Income') cur.income += Number(t.TotalAmount) || 0;
      map.set(month, cur);
    });

    const sorted = Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6);

    const maxVal =
      sorted.reduce((m, [, v]) => Math.max(m, v.expense, v.income), 0) || 1;

    return sorted.map(([month, v]) => ({
      month,
      expense: v.expense,
      income: v.income,
      expensePct: Math.max(4, Math.round((v.expense / maxVal) * 100)),
      incomePct: Math.max(4, Math.round((v.income / maxVal) * 100)),
    }));
  }, [activeTx]);

  const recentFeed = useMemo(() => {
    const txItems = transactions.map((t) => ({
      id: t.ID,
      date: t.Date,
      title: t.Title,
      subtitle: `${t.Category} · ${t.PaidBy}`,
      amount: t.TotalAmount,
      kind: t.Type,
      status: t.Status,
    }));
    const stlItems = settlements.map((s) => ({
      id: s.ID,
      date: s.Date,
      title: `${s.FromMember} → ${s.ToMember}`,
      subtitle: `Settlement · ${s.PaymentMode}`,
      amount: s.Amount,
      kind: 'Settlement' as const,
      status: s.Status,
    }));

    return [...txItems, ...stlItems]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 6);
  }, [transactions, settlements]);

  const netCashflow =
    summary.totalIncomeAllTime +
    summary.totalCapitalAllTime -
    summary.totalSpendAllTime;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F201D]">
            Dashboard
          </h2>
          <p className="text-sm text-[#6B6D68]">
            Startup cashflow, category spend, and recent ledger activity.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="ui-btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        )}
      </div>

      {/* Top 4 Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Total Expenses
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#E5908B] bg-[#F3A29E]/55 text-[#691916]">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#1F201D]">
            {formatINR(summary.totalSpendAllTime)}
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            This month: {formatINR(summary.totalSpendCurrentMonth)}
          </p>
        </div>

        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Total Income
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#84DEC0] bg-[#A3EBD0]/65 text-[#123325]">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#176846]">
            {formatINR(summary.totalIncomeAllTime)}
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            Capital: {formatINR(summary.totalCapitalAllTime)}
          </p>
        </div>

        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Net Cashflow
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#DCD9D0] bg-[#EFEDE7] text-[#2B2C28]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              netCashflow >= 0 ? 'text-[#176846]' : 'text-[#9B2C27]'
            }`}
          >
            {formatINR(netCashflow, true)}
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            (Income + Capital) − Expenses
          </p>
        </div>

        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Pending to Settle
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#E8D58A] bg-[#F6DF8F]/70 text-[#5C4305]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#1F201D]">
            {formatINR(summary.pendingSettlementsTotal)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="mt-1 text-xs font-semibold text-[#176846] hover:underline"
          >
            View founder balances →
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="ui-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#1E8E63]" />
              <h3 className="text-sm font-bold text-[#1F201D]">
                Monthly Expense vs Income
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-[#6B6D68]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3A3C38]" />
                Expense
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#63D4AB]" />
                Income
              </span>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#868882]">
              No active monthly data yet.
            </p>
          ) : (
            <div className="space-y-4">
              {monthlySeries.map((m) => (
                <div key={m.month} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#2B2C28]">
                      {m.month}
                    </span>
                    <span className="font-mono text-[#6B6D68]">
                      Exp {formatINR(m.expense)} · Inc {formatINR(m.income)}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAE8E1] shadow-inner">
                      <div
                        className="h-full rounded-full bg-[#3A3C38] transition-all duration-500"
                        style={{ width: `${m.expense > 0 ? m.expensePct : 0}%` }}
                      />
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAE8E1] shadow-inner">
                      <div
                        className="h-full rounded-full bg-[#63D4AB] transition-all duration-500"
                        style={{ width: `${m.income > 0 ? m.incomePct : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ui-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-[#1E8E63]" />
            <h3 className="text-sm font-bold text-[#1F201D]">
              Spend by Category
            </h3>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#868882]">
              No active expenses recorded yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#2B2C28]">
                      {item.category}
                    </span>
                    <span className="font-mono font-semibold text-[#1F201D]">
                      {formatINR(item.amount)}{' '}
                      <span className="font-normal text-[#868882]">
                        ({item.pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EAE8E1] shadow-inner">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="ui-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#1E8E63]" />
            <h3 className="text-sm font-bold text-[#1F201D]">Recent Activity</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-[#176846] hover:underline"
          >
            View all →
          </button>
        </div>

        {recentFeed.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#868882]">
            No transactions or settlements recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#EAE8E1]">
            {recentFeed.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 py-3 ${
                  item.status === 'Cancelled' ? 'opacity-55' : ''
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-semibold text-[#1F201D] ${
                      item.status === 'Cancelled' ? 'line-through' : ''
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-[#6B6D68]">
                    {item.date} · {item.subtitle}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`font-mono text-sm font-bold ${
                      item.kind === 'Income'
                        ? 'text-[#176846]'
                        : item.kind === 'Settlement'
                        ? 'text-[#2B2C28]'
                        : 'text-[#1F201D]'
                    }`}
                  >
                    {item.kind === 'Income' ? '+' : ''}
                    {formatINR(item.amount)}
                  </span>
                  <span className="block text-[10px] font-medium text-[#868882]">
                    {item.kind}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
