import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  Ban,
  ExternalLink,
  Plus,
} from 'lucide-react';
import type { MemberRole, Settlement } from '../types';
import { formatINR } from '../utils/finance';

interface SettlementsViewProps {
  settlements: Settlement[];
  role: MemberRole;
  onAdd: () => void;
  onCancel: (settlement: Settlement) => void;
}

export function SettlementsView({
  settlements,
  role,
  onAdd,
  onCancel,
}: SettlementsViewProps) {
  const isAdmin = role === 'Admin';
  const sorted = [...settlements].sort((a, b) =>
    (b.Date || '').localeCompare(a.Date || '')
  );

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
            Settlements
          </h2>
          <p className="text-sm text-slate-500">
            History of repayments between co-founders.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Record Settlement
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <ArrowLeftRight className="mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            No settlements recorded yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Repayments between co-founders will appear here.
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
                    <th className="px-4 py-3">Transfer</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-center">Proof</th>
                    {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sorted.map((s) => {
                    const isCancelled = s.Status === 'Cancelled';
                    return (
                      <tr
                        key={s.ID}
                        className={`transition hover:bg-slate-50/70 ${
                          isCancelled ? 'bg-slate-50/60 opacity-60' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                          {s.Date}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-medium text-slate-900">
                            <span className={isCancelled ? 'line-through' : ''}>
                              {s.FromMember}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <span className={isCancelled ? 'line-through' : ''}>
                              {s.ToMember}
                            </span>
                            {isCancelled && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                                Cancelled
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            {s.PaymentMode}
                          </span>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500">
                          {s.Notes || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-emerald-700">
                          {formatINR(s.Amount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {s.ProofURL ? (
                            <a
                              href={s.ProofURL}
                              target="_blank"
                              rel="noreferrer"
                              title="Open proof"
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            {!isCancelled && (
                              <button
                                type="button"
                                onClick={() => onCancel(s)}
                                title="Cancel settlement"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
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
            {sorted.map((s) => {
              const isCancelled = s.Status === 'Cancelled';
              return (
                <div
                  key={s.ID}
                  className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs ${
                    isCancelled ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <span>{s.FromMember}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <span>{s.ToMember}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {s.Date}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-emerald-700">
                      {formatINR(s.Amount)}
                    </span>
                  </div>

                  {s.Notes && (
                    <p className="mt-2 text-xs text-slate-500">{s.Notes}</p>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        {s.PaymentMode}
                      </span>
                      {isCancelled && (
                        <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          Cancelled
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {s.ProofURL && (
                        <a
                          href={s.ProofURL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-indigo-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Proof
                        </a>
                      )}
                      {isAdmin && !isCancelled && (
                        <button
                          type="button"
                          onClick={() => onCancel(s)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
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
