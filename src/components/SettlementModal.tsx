import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, IndianRupee, Loader2, X } from 'lucide-react';
import type {
  FileUploadPayload,
  Member,
  PaymentMode,
  SettlementInput,
  TransferSuggestion,
} from '../types';
import { fileToUploadPayload } from '../services/api';

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Other'];

interface SettlementModalProps {
  isOpen: boolean;
  members: Member[];
  prefillTransfer: TransferSuggestion | null;
  onClose: () => void;
  onSubmit: (input: SettlementInput) => Promise<void>;
}

export function SettlementModal({
  isOpen,
  members,
  prefillTransfer,
  onClose,
  onSubmit,
}: SettlementModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [fromMember, setFromMember] = useState(
    members[1]?.Name || members[0]?.Name || ''
  );
  const [toMember, setToMember] = useState(members[0]?.Name || '');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [notes, setNotes] = useState('');
  const [proofFile, setProofFile] = useState<FileUploadPayload | null>(null);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFileError('');
    setFormError('');
    setProofFile(null);
    setDate(today);

    if (prefillTransfer) {
      setFromMember(prefillTransfer.from.Name);
      setToMember(prefillTransfer.to.Name);
      setAmount(String(prefillTransfer.amount));
      setPaymentMode('UPI');
      setNotes('Balance settlement');
    } else {
      setFromMember(members[1]?.Name || members[0]?.Name || '');
      setToMember(members[0]?.Name || '');
      setAmount('');
      setPaymentMode('UPI');
      setNotes('');
    }
  }, [isOpen, prefillTransfer, members, today]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setProofFile(null);
      return;
    }
    try {
      const payload = await fileToUploadPayload(file);
      setProofFile(payload);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Invalid file.');
      setProofFile(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const numericAmount = Number(amount) || 0;
    if (fromMember === toMember) {
      setFormError('From Member and To Member must be different.');
      return;
    }
    if (numericAmount <= 0) {
      setFormError('Amount must be greater than zero.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        date,
        fromMember,
        toMember,
        amount: numericAmount,
        paymentMode,
        proofFile,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to record settlement.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmitting && onClose()}
            className="fixed inset-0 bg-[#1F201D]/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            className="ui-card relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden"
          >
            {/* Fixed Header */}
            <div className="flex items-center justify-between border-b border-[#EAE8E1] bg-[#FAF9F6] px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#1F201D] sm:text-lg">
                  Record Settlement
                </h3>
                <p className="text-xs text-[#6B6D68]">
                  Log a repayment between co-founders.
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-full p-1.5 text-[#6B6D68] transition hover:bg-[#EAE8E1] hover:text-[#1F201D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form
              id="settlement-form"
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    From (Payer)
                  </label>
                  <select
                    value={fromMember}
                    onChange={(e) => setFromMember(e.target.value)}
                    className="ui-input px-3.5 py-2.5"
                  >
                    {members.map((m) => (
                      <option key={m.MemberID} value={m.Name}>
                        {m.Name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    To (Recipient)
                  </label>
                  <select
                    value={toMember}
                    onChange={(e) => setToMember(e.target.value)}
                    className="ui-input px-3.5 py-2.5"
                  >
                    {members.map((m) => (
                      <option key={m.MemberID} value={m.Name}>
                        {m.Name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Amount (₹) <span className="text-[#C74B45]">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                      className="ui-input py-2.5 pl-9 pr-3.5 font-mono font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Date <span className="text-[#C74B45]">*</span>
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="ui-input px-3.5 py-2.5"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                    className="ui-input px-3.5 py-2.5"
                  >
                    {PAYMENT_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                  Payment Proof (Optional, max 5 MB)
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-dashed border-[#C8C7C1] bg-[#F8F7F4] px-4 py-3 text-xs text-[#5A5B56] transition hover:border-[#63D4AB] hover:bg-[#D9F7EA]/30">
                  <FileUp className="h-4 w-4 shrink-0 text-[#1E8E63]" />
                  <span className="truncate">
                    {proofFile ? proofFile.name : 'Upload UPI screenshot or PDF...'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {fileError && (
                  <p className="mt-1 text-xs font-semibold text-[#9B2C27]">
                    {fileError}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="UPI ref ID, remarks..."
                  className="ui-input px-3.5 py-2"
                />
              </div>

              {formError && (
                <div className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-4 py-2 text-xs font-semibold text-[#691916]">
                  {formError}
                </div>
              )}
            </form>

            {/* Fixed Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-[#EAE8E1] bg-[#FAF9F6] px-6 py-4">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="ui-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="settlement-form"
                disabled={isSubmitting}
                className="ui-btn-primary"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Recording...' : 'Record Settlement'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
