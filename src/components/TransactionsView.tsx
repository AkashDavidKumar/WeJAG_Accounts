import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Ban,
  ExternalLink,
  Pencil,
  Plus,
  ReceiptText,
  Search,
} from 'lucide-react';
import type {
  MemberRole,
  RecordStatus,
  Settlement,
  Transaction,
  TransactionType,
} from '../types';
import { formatINR } from '../utils/finance';

const PRESET_CATEGORIES: string[] = [
  'Hosting/Cloud',
  'Domains',
  'Software/Tools',
  'Marketing',
  'Legal',
  'Hardware',
  'Misc',
];

type UnifiedType = 'All' | TransactionType | 'Settlement';

const TYPES: UnifiedType[] = [
  'All',
  'Expense',
  'Income',
  'Capital Contribution',
  'Settlement',
];

interface UnifiedLedgerRow {
  id: string;
  kind: 'tx' | 'settlement';
  date: string;
  title: string;
  category: string;
  type: TransactionType | 'Settlement';
  paidBy: string;
  splitLabel: string;
  amount: number;
  receiptUrl: string;
  status: RecordStatus;
  notes: string;
  rawTx?: Transaction;
  rawSettlement?: Settlement;
}

interface TransactionsViewProps {
  transactions: Transaction[];
  settlements: Settlement[];
  role: MemberRole;
  onAdd: () => void;
  onEdit: (tx: Transaction) => void;
  onCancel: (tx: Transaction) => void;
  onCancelSettlement: (settlement: Settlement) => void;
}

export function TransactionsView({
  transactions,
  settlements,
  role,
  onAdd,
  onEdit,
  onCancel,
  onCancelSettlement,
}: TransactionsViewProps) {
  const isAdmin = role === 'Admin';

  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<UnifiedType>('All');
  const [search, setSearch] = useState<string>('');
  const [showCancelled, setShowCancelled] = useState<boolean>(false);

  const unifiedRows = useMemo<UnifiedLedgerRow[]>(() => {
    const txRows: UnifiedLedgerRow[] = transactions.map((tx) => ({
      id: tx.ID,
      kind: 'tx',
      date: tx.Date,
      title: tx.Title,
      category: tx.Category,
      type: tx.Type,
      paidBy: tx.PaidBy,
      splitLabel: tx.SplitMode,
      amount: tx.TotalAmount,
      receiptUrl: tx.ReceiptURL,
      status: tx.Status,
      notes: tx.Notes,
      rawTx: tx,
    }));

    const settlementRows: UnifiedLedgerRow[] = settlements.map((s) => ({
      id: s.ID,
      kind: 'settlement',
      date: s.Date,
      title: `Settlement: ${s.FromMember} → ${s.ToMember}`,
      category: s.PaymentMode,
      type: 'Settlement',
      paidBy: s.FromMember,
      splitLabel: `To ${s.ToMember}`,
      amount: s.Amount,
      receiptUrl: s.ProofURL,
      status: s.Status,
      notes: s.Notes,
      rawSettlement: s,
    }));

    return [...txRows, ...settlementRows];
  }, [transactions, settlements]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_CATEGORIES);
    unifiedRows.forEach((r) => {
      if (r.category && r.category.trim()) {
        set.add(r.category.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [unifiedRows]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    unifiedRows.forEach((r) => {
      if (r.date && r.date.length >= 7) {
        set.add(r.date.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [unifiedRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedRows
      .filter((r) => {
        if (!showCancelled && r.status === 'Cancelled') return false;
        if (monthFilter !== 'All' && !(r.date || '').startsWith(monthFilter))
          return false;
        if (categoryFilter !== 'All' && r.category !== categoryFilter)
          return false;
        if (typeFilter !== 'All' && r.type !== typeFilter) return false;
        if (
          q &&
          !r.title.toLowerCase().includes(q) &&
          !r.paidBy.toLowerCase().includes(q) &&
          !(r.notes || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [unifiedRows, showCancelled, monthFilter, categoryFilter, typeFilter, search]);

  const getTypeBadgeClass = (t: UnifiedLedgerRow['type']) => {
    if (t === 'Income')
      return 'border border-[#84DEC0] bg-[#B4F0D6] text-[#123325]';
    if (t === 'Capital Contribution')
      return 'border border-[#DCD9D0] bg-[#EFEDE7] text-[#2B2C28]';
    if (t === 'Settlement')
      return 'border border-[#9ED9C5] bg-[#D9F7EA] text-[#123325]';
    return 'border border-[#E8D58A] bg-[#F6DF8F]/80 text-[#5C4305]';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1F201D]">
            Transactions
          </h2>
          <p className="text-sm text-[#6B6D68]">
            Showing {filtered.length} of {unifiedRows.length} records (including settlements)
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="ui-btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="ui-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, payer, notes..."
            className="ui-input rounded-full py-2 pl-10 pr-4"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Filter by month"
          className="ui-input rounded-full px-3.5 py-2"
        >
          <option value="All">All Months</option>
          {availableMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="ui-input rounded-full px-3.5 py-2"
        >
          {availableCategories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as UnifiedType)}
          aria-label="Filter by type"
          className="ui-input rounded-full px-3.5 py-2"
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All Types' : t}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-medium text-[#5A5B56] sm:col-span-2 lg:col-span-5">
          <input
            type="checkbox"
            checked={showCancelled}
            onChange={(e) => setShowCancelled(e.target.checked)}
            className="h-4 w-4 rounded border-[#C8C7C1] text-[#1E8E63] focus:ring-[#A3EBD0]"
          />
          Show Cancelled Entries
        </label>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="ui-card flex flex-col items-center justify-center border-dashed py-14 text-center">
          <ReceiptText className="mb-3 h-10 w-10 text-[#B8B5AC]" />
          <p className="text-sm font-semibold text-[#2B2C28]">
            No matching transactions
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            Try adjusting your filters or search query.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="ui-card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAE8E1] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Title</th>
                    <th className="px-4 py-3.5">Category / Type</th>
                    <th className="px-4 py-3.5">Paid By</th>
                    <th className="px-4 py-3.5">Split / To</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-4 py-3.5 text-center">Receipt</th>
                    {isAdmin && <th className="px-4 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE8E1]">
                  {filtered.map((row) => {
                    const isCancelled = row.status === 'Cancelled';
                    return (
                      <tr
                        key={row.id}
                        className={`transition hover:bg-[#FAF9F6] ${
                          isCancelled ? 'bg-[#F8F7F4] opacity-60' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#6B6D68]">
                          {row.date}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold text-[#1F201D] ${
                                isCancelled ? 'line-through' : ''
                              }`}
                            >
                              {row.title}
                            </span>
                            {isCancelled && (
                              <span className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-2 py-0.5 text-[10px] font-semibold text-[#691916]">
                                Cancelled
                              </span>
                            )}
                          </div>
                          {row.notes && (
                            <p className="mt-0.5 max-w-xs truncate text-xs text-[#6B6D68]">
                              {row.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="rounded-full border border-[#DCD9D0] bg-[#EFEDE7] px-2.5 py-0.5 text-xs font-medium text-[#2B2C28]">
                              {row.category}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getTypeBadgeClass(
                                row.type
                              )}`}
                            >
                              {row.type}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[#2B2C28]">
                          {row.paidBy}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#6B6D68]">
                          {row.splitLabel}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-[#1F201D]">
                          {formatINR(row.amount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {row.receiptUrl ? (
                            <a
                              href={row.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Open receipt / proof"
                              className="inline-flex items-center justify-center rounded-full p-1.5 text-[#176846] transition hover:bg-[#D9F7EA]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <span className="text-xs text-[#C8C7C1]">—</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            {!isCancelled && (
                              <div className="inline-flex items-center gap-1">
                                {row.kind === 'tx' && row.rawTx && (
                                  <button
                                    type="button"
                                    onClick={() => onEdit(row.rawTx!)}
                                    title="Edit transaction"
                                    className="rounded-full p-1.5 text-[#6B6D68] transition hover:bg-[#EFEDE7] hover:text-[#1F201D]"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (row.kind === 'tx' && row.rawTx) {
                                      onCancel(row.rawTx);
                                    } else if (
                                      row.kind === 'settlement' &&
                                      row.rawSettlement
                                    ) {
                                      onCancelSettlement(row.rawSettlement);
                                    }
                                  }}
                                  title={
                                    row.kind === 'tx'
                                      ? 'Cancel transaction'
                                      : 'Cancel settlement'
                                  }
                                  className="rounded-full p-1.5 text-[#6B6D68] transition hover:bg-[#F3A29E]/50 hover:text-[#691916]"
                                >
                                  <Ban className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((row) => {
              const isCancelled = row.status === 'Cancelled';
              return (
                <div
                  key={row.id}
                  className={`ui-card p-4 ${isCancelled ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`font-semibold text-[#1F201D] ${
                          isCancelled ? 'line-through' : ''
                        }`}
                      >
                        {row.title}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[#6B6D68]">
                        {row.date} · {row.paidBy}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-[#1F201D]">
                      {formatINR(row.amount)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full border border-[#DCD9D0] bg-[#EFEDE7] px-2.5 py-0.5 text-xs font-medium text-[#2B2C28]">
                        {row.category}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getTypeBadgeClass(
                          row.type
                        )}`}
                      >
                        {row.type}
                      </span>
                      {isCancelled && (
                        <span className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-2.5 py-0.5 text-xs font-semibold text-[#691916]">
                          Cancelled
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {row.receiptUrl && (
                        <a
                          href={row.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ui-btn-secondary px-2.5 py-1 text-xs text-[#176846]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {row.kind === 'settlement' ? 'Proof' : 'Receipt'}
                        </a>
                      )}
                      {isAdmin && !isCancelled && (
                        <>
                          {row.kind === 'tx' && row.rawTx && (
                            <button
                              type="button"
                              onClick={() => onEdit(row.rawTx!)}
                              className="ui-btn-secondary p-1.5"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (row.kind === 'tx' && row.rawTx) {
                                onCancel(row.rawTx);
                              } else if (
                                row.kind === 'settlement' &&
                                row.rawSettlement
                              ) {
                                onCancelSettlement(row.rawSettlement);
                              }
                            }}
                            className="rounded-full border border-[#E5908B] bg-[#F3A29E]/50 p-1.5 text-[#691916]"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
}
