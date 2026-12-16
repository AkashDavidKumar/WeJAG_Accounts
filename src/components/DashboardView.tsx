import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Coins,
  IndianRupee,
  Plus,
  Scale,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import type { FinancialSummary, MemberRole, TransferSuggestion } from '../types';
import { formatINR } from '../utils/finance';

interface DashboardViewProps {
  summary: FinancialSummary;
  role: MemberRole;
  onQuickSettle: (transfer: TransferSuggestion) => void;
  onOpenAddTransaction: () => void;
}

export function DashboardView({
  summary,
  role,
  onQuickSettle,
  onOpenAddTransaction,
}: DashboardViewProps) {
  const isAdmin = role === 'Admin';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Financial Overview
          </h2>
          <p className="text-sm text-slate-500">
            Live balances across all active expenses and settlements.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        )}
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Spend (All-Time)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
            {formatINR(summary.totalSpendAllTime)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Income: <span className="font-mono font-medium text-emerald-700">{formatINR(summary.totalIncomeAllTime)}</span>
            {summary.totalCapitalAllTime > 0 && (
              <>
                {' '}· Capital:{' '}
                <span className="font-mono font-medium text-slate-700">
                  {formatINR(summary.totalCapitalAllTime)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              This Month&apos;s Spend
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
            {formatINR(summary.totalSpendCurrentMonth)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <TrendingUp className="h-3.5 w-3.5 text-sky-600" />
            Active expenses for current month
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Settlements
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Scale className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900">
            {formatINR(summary.pendingSettlementsTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.suggestedTransfers.length === 0
              ? 'All co-founders are settled up'
              : `${summary.suggestedTransfers.length} transfer${
                  summary.suggestedTransfers.length > 1 ? 's' : ''
                } needed to settle`}
          </p>
        </div>
      </div>

      {/* 3 Member Balance Cards */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
          Co-Founder Balances
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {summary.memberBalances.map((item) => {
            const isPositive = item.netBalance > 0;
            const isNegative = item.netBalance < 0;

            const badgeClass = isPositive
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : isNegative
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-slate-200 bg-slate-100 text-slate-600';

            const statusLabel = isPositive
              ? 'Owed Money'
              : isNegative
              ? 'Owes Money'
              : 'Settled';

            return (
              <div
                key={item.member.MemberID}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                      {item.member.MemberID}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.member.Name}
                      </p>
                      <p className="text-xs text-slate-500">{item.member.Role}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      Net Balance
                    </span>
                    <span
                      className={`font-mono text-xl font-bold ${
                        isPositive
                          ? 'text-emerald-600'
                          : isNegative
                          ? 'text-rose-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatINR(item.netBalance, true)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="block text-slate-500">Paid</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatINR(item.totalPaid)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Share</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatINR(item.totalShare)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Sent</span>
                      <span className="font-mono font-medium text-slate-700">
                        {formatINR(item.settlementsSent)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Received</span>
                      <span className="font-mono font-medium text-slate-700">
                        {formatINR(item.settlementsReceived)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Who Owes Whom Settlement Banner */}
      <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <Coins className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Who Owes Whom — Minimum Transfers
          </h3>
        </div>

        {summary.suggestedTransfers.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            All balances are at ₹0. No pending transfers!
          </div>
        ) : (
          <div className="space-y-2.5">
            {summary.suggestedTransfers.map((tr, idx) => (
              <div
                key={`${tr.from.MemberID}-${tr.to.MemberID}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                    <UserCheck className="h-4 w-4 text-rose-500" />
                    {tr.from.Name}
                  </span>
                  <span className="text-slate-400">pays</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatINR(tr.amount)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <span className="font-semibold text-emerald-700">
                    {tr.to.Name}
                  </span>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onQuickSettle(tr)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Record Settlement
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
