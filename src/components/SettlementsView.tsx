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
          <h2 className="text-2xl font-bold tracking-tight text-[#1F201D]">
            Settlements
          </h2>
          <p className="text-sm text-[#6B6D68]">
            History of repayments between co-founders.
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={onAdd} className="ui-btn-primary">
            <Plus className="h-4 w-4" />
            Record Settlement
          </button>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="ui-card flex flex-col items-center justify-center border-dashed py-14 text-center">
          <ArrowLeftRight className="mb-3 h-10 w-10 text-[#B8B5AC]" />
          <p className="text-sm font-semibold text-[#2B2C28]">
            No settlements recorded yet
          </p>
          <p className="mt-1 text-xs text-[#6B6D68]">
            Repayments between co-founders will appear here.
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
                    <th className="px-4 py-3.5">Transfer</th>
                    <th className="px-4 py-3.5">Mode</th>
                    <th className="px-4 py-3.5">Notes</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-4 py-3.5 text-center">Proof</th>
                    {isAdmin && <th className="px-4 py-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE8E1]">
                  {sorted.map((s) => {
                    const isCancelled = s.Status === 'Cancelled';
                    return (
                      <tr
                        key={s.ID}
                        className={`transition hover:bg-[#FAF9F6] ${
                          isCancelled ? 'bg-[#F8F7F4] opacity-60' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#6B6D68]">
                          {s.Date}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-semibold text-[#1F201D]">
                            <span className={isCancelled ? 'line-through' : ''}>
                              {s.FromMember}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#868882]" />
                            <span className={isCancelled ? 'line-through' : ''}>
                              {s.ToMember}
                            </span>
                            {isCancelled && (
                              <span className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-2 py-0.5 text-[10px] font-semibold text-[#691916]">
                                Cancelled
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full border border-[#84DEC0] bg-[#D9F7EA] px-2.5 py-0.5 text-xs font-semibold text-[#123325]">
                            {s.PaymentMode}
                          </span>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-[#6B6D68]">
                          {s.Notes || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-[#176846]">
                          {formatINR(s.Amount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {s.ProofURL ? (
                            <a
                              href={s.ProofURL}
                              target="_blank"
                              rel="noreferrer"
                              title="Open proof"
                              className="inline-flex items-center justify-center rounded-full p-1.5 text-[#176846] transition hover:bg-[#D9F7EA]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : (
                            <span className="text-xs text-[#C8C7C1]">—</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            {!isCancelled && (
                              <button
                                type="button"
                                onClick={() => onCancel(s)}
                                title="Cancel settlement"
                                className="rounded-full p-1.5 text-[#6B6D68] transition hover:bg-[#F3A29E]/50 hover:text-[#691916]"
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
                  className={`ui-card p-4 ${isCancelled ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F201D]">
                        <span>{s.FromMember}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#868882]" />
                        <span>{s.ToMember}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[#6B6D68]">
                        {s.Date}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-[#176846]">
                      {formatINR(s.Amount)}
                    </span>
                  </div>

                  {s.Notes && (
                    <p className="mt-2 text-xs text-[#6B6D68]">{s.Notes}</p>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-[#84DEC0] bg-[#D9F7EA] px-2.5 py-0.5 text-xs font-semibold text-[#123325]">
                        {s.PaymentMode}
                      </span>
                      {isCancelled && (
                        <span className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-2.5 py-0.5 text-xs font-semibold text-[#691916]">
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
                          className="ui-btn-secondary px-2.5 py-1 text-xs text-[#176846]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Proof
                        </a>
                      )}
                      {isAdmin && !isCancelled && (
                        <button
                          type="button"
                          onClick={() => onCancel(s)}
                          className="rounded-full border border-[#E5908B] bg-[#F3A29E]/50 p-1.5 text-[#691916]"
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
