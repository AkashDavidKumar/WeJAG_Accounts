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
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types';
import { formatINR } from '../utils/finance';

const CATEGORIES: ('All' | TransactionCategory)[] = [
  'All',
  'Hosting/Cloud',
  'Domains',
  'Software/Tools',
  'Marketing',
  'Legal',
  'Hardware',
  'Misc',
];

const TYPES: ('All' | TransactionType)[] = [
  'All',
  'Expense',
  'Income',
  'Capital Contribution',
];

interface TransactionsViewProps {
  transactions: Transaction[];
  role: MemberRole;
  onAdd: () => void;
  onEdit: (tx: Transaction) => void;
  onCancel: (tx: Transaction) => void;
}

export function TransactionsView({
  transactions,
  role,
  onAdd,
  onEdit,
  onCancel,
}: TransactionsViewProps) {
  const isAdmin = role === 'Admin';

  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [showCancelled, setShowCancelled] = useState<boolean>(false);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => {
      if (t.Date && t.Date.length >= 7) {
        set.add(t.Date.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (!showCancelled && t.Status === 'Cancelled') return false;
        if (monthFilter !== 'All' && !(t.Date || '').startsWith(monthFilter))
          return false;
        if (categoryFilter !== 'All' && t.Category !== categoryFilter)
          return false;
        if (typeFilter !== 'All' && t.Type !== typeFilter) return false;
        if (
          q &&
          !t.Title.toLowerCase().includes(q) &&
          !t.PaidBy.toLowerCase().includes(q) &&
          !(t.Notes || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.Date || '').localeCompare(a.Date || ''));
  }, [transactions, showCancelled, monthFilter, categoryFilter, typeFilter, search]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Transactions
          </h2>
          <p className="text-sm text-slate-500">
            Showing {filtered.length} of {transactions.length} records
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, payer, notes..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          aria-label="Filter by month"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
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
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by type"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All Types' : t}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 sm:col-span-2 lg:col-span-5">
          <input
            type="checkbox"
            checked={showCancelled}
            onChange={(e) => setShowCancelled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Show Cancelled Entries
        </label>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <ReceiptText className="mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            No matching transactions
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try adjusting your filters or search query.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Category / Type</th>
                    <th className="px-4 py-3">Paid By</th>
                    <th className="px-4 py-3">Split</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-center">Receipt</th>
                    {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((tx) => {
                    const isCancelled = tx.Status === 'Cancelled';
                    return (
                      <tr
                        key={tx.ID}
                        className={`transition hover:bg-slate-50/70 ${
                          isCancelled ? 'bg-slate-50/60 opacity-60' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                          {tx.Date}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-medium text-slate-900 ${
                                isCancelled ? 'line-through' : ''
                              }`}
                            >
                              {tx.Title}
                            </span>
                            {isCancelled && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                                Cancelled
                              </span>
                            )}
                          </div>
                          {tx.Notes && (
                            <p className="mt-0.5 truncate text-xs text-slate-500 max-w-xs">
                              {tx.Notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {tx.Category}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                tx.Type === 'Income'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : tx.Type === 'Capital Contribution'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {tx.Type}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {tx.PaidBy}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                          {tx.SplitMode}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-900">
                          {formatINR(tx.TotalAmount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {tx.ReceiptURL ? (
                            <a
                              href={tx.ReceiptURL}
                              target="_blank"
                              rel="noreferrer"
                              title="Open receipt"
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            {!isCancelled && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEdit(tx)}
                                  title="Edit transaction"
                                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancel(tx)}
                                  title="Cancel transaction"
                                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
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
            {filtered.map((tx) => {
              const isCancelled = tx.Status === 'Cancelled';
              return (
                <div
                  key={tx.ID}
                  className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs ${
                    isCancelled ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`font-semibold text-slate-900 ${
                          isCancelled ? 'line-through' : ''
                        }`}
                      >
                        {tx.Title}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {tx.Date} · Paid by {tx.PaidBy}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-slate-900">
                      {formatINR(tx.TotalAmount)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {tx.Category}
                      </span>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                        {tx.Type}
                      </span>
                      {isCancelled && (
                        <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          Cancelled
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {tx.ReceiptURL && (
                        <a
                          href={tx.ReceiptURL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-indigo-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Receipt
                        </a>
                      )}
                      {isAdmin && !isCancelled && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancel(tx)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600"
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
