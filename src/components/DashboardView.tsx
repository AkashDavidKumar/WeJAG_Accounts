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
          <h2 className="text-2xl font-bold tracking-tight text-[#1F201D]">
            Financial Overview
          </h2>
          <p className="text-sm text-[#6B6D68]">
            Live balances across all active expenses and settlements.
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

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Total Spend (All-Time)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#84DEC0] bg-[#A3EBD0]/60 text-[#123325]">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#1F201D]">
            {formatINR(summary.totalSpendAllTime)}
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            Income:{' '}
            <span className="font-mono font-semibold text-[#176846]">
              {formatINR(summary.totalIncomeAllTime)}
            </span>
            {summary.totalCapitalAllTime > 0 && (
              <>
                {' '}
                · Capital:{' '}
                <span className="font-mono font-medium text-[#2B2C28]">
                  {formatINR(summary.totalCapitalAllTime)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              This Month&apos;s Spend
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#DCD9D0] bg-[#EFEDE7] text-[#2B2C28]">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#1F201D]">
            {formatINR(summary.totalSpendCurrentMonth)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-[#6B6D68]">
            <TrendingUp className="h-3.5 w-3.5 text-[#1E8E63]" />
            Active expenses for current month
          </p>
        </div>

        <div className="ui-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
              Pending Settlements
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#E8D58A] bg-[#F6DF8F]/70 text-[#5C4305]">
              <Scale className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#1F201D]">
            {formatINR(summary.pendingSettlementsTotal)}
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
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
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
          Co-Founder Balances
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {summary.memberBalances.map((item) => {
            const isPositive = item.netBalance > 0;
            const isNegative = item.netBalance < 0;

            const badgeClass = isPositive
              ? 'border-[#84DEC0] bg-[#B4F0D6] text-[#123325]'
              : isNegative
              ? 'border-[#E5908B] bg-[#F3A29E]/85 text-[#691916]'
              : 'border-[#DCD9D0] bg-[#EFEDE7] text-[#454642]';

            const statusLabel = isPositive
              ? 'Owed Money'
              : isNegative
              ? 'Owes Money'
              : 'Settled';

            return (
              <div
                key={item.member.MemberID}
                className="ui-card p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCD9D0] bg-[#EFEDE7] text-xs font-bold text-[#2B2C28]">
                      {item.member.MemberID}
                    </div>
                    <div>
                      <p className="font-semibold text-[#1F201D]">
                        {item.member.Name}
                      </p>
                      <p className="text-xs text-[#6B6D68]">{item.member.Role}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${badgeClass}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <div className="mt-4 border-t border-[#EAE8E1] pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-medium text-[#6B6D68]">
                      Net Balance
                    </span>
                    <span
                      className={`font-mono text-xl font-bold ${
                        isPositive
                          ? 'text-[#176846]'
                          : isNegative
                          ? 'text-[#9B2C27]'
                          : 'text-[#2B2C28]'
                      }`}
                    >
                      {formatINR(item.netBalance, true)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-[#EAE8E1] bg-[#F8F7F4] p-3 text-xs">
                    <div>
                      <span className="block text-[#6B6D68]">Paid</span>
                      <span className="font-mono font-semibold text-[#1F201D]">
                        {formatINR(item.totalPaid)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6B6D68]">Share</span>
                      <span className="font-mono font-semibold text-[#1F201D]">
                        {formatINR(item.totalShare)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6B6D68]">Sent</span>
                      <span className="font-mono font-medium text-[#454642]">
                        {formatINR(item.settlementsSent)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6B6D68]">Received</span>
                      <span className="font-mono font-medium text-[#454642]">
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
      <div className="ui-card bg-[#FAF9F6] p-6">
        <div className="mb-3 flex items-center gap-2">
          <Coins className="h-5 w-5 text-[#1E8E63]" />
          <h3 className="text-base font-bold text-[#1F201D]">
            Who Owes Whom — Minimum Transfers
          </h3>
        </div>

        {summary.suggestedTransfers.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-full border border-[#84DEC0] bg-[#B4F0D6]/75 px-4 py-2.5 text-sm font-semibold text-[#123325]">
            <CheckCircle2 className="h-5 w-5 text-[#176846]" />
            All balances are at ₹0. No pending transfers!
          </div>
        ) : (
          <div className="space-y-2.5">
            {summary.suggestedTransfers.map((tr, idx) => (
              <div
                key={`${tr.from.MemberID}-${tr.to.MemberID}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E2DC] bg-white px-4 py-3 shadow-2xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#9B2C27]">
                    <UserCheck className="h-4 w-4 text-[#C74B45]" />
                    {tr.from.Name}
                  </span>
                  <span className="text-[#868882]">pays</span>
                  <span className="font-mono font-bold text-[#1F201D]">
                    {formatINR(tr.amount)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#868882]" />
                  <span className="font-semibold text-[#176846]">
                    {tr.to.Name}
                  </span>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onQuickSettle(tr)}
                    className="ui-btn-primary px-3.5 py-1.5 text-xs"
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
