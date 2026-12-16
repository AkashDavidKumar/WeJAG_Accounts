import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, Loader2, Paperclip, X } from 'lucide-react';
import type {
  FileUploadPayload,
  Member,
  SplitMode,
  Transaction,
  TransactionCategory,
  TransactionInput,
  TransactionType,
} from '../types';
import { computeEqualSplit, formatINR } from '../utils/finance';
import { fileToUploadPayload } from '../services/api';

const CATEGORIES: TransactionCategory[] = [
  'Hosting/Cloud',
  'Domains',
  'Software/Tools',
  'Marketing',
  'Legal',
  'Hardware',
  'Misc',
];

const TYPES: TransactionType[] = ['Expense', 'Income', 'Capital Contribution'];

interface TransactionModalProps {
  isOpen: boolean;
  members: Member[];
  editingTx: Transaction | null;
  onClose: () => void;
  onSubmit: (input: TransactionInput) => Promise<void>;
}

export function TransactionModal({
  isOpen,
  members,
  editingTx,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Hosting/Cloud');
  const [type, setType] = useState<TransactionType>('Expense');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidBy, setPaidBy] = useState(members[0]?.Name || '');
  const [splitMode, setSplitMode] = useState<SplitMode>('Equal');
  const [shareM1, setShareM1] = useState('0');
  const [shareM2, setShareM2] = useState('0');
  const [shareM3, setShareM3] = useState('0');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<FileUploadPayload | null>(null);
  const [existingReceiptUrl, setExistingReceiptUrl] = useState('');
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFileError('');
    setFormError('');
    setReceiptFile(null);

    if (editingTx) {
      setDate(editingTx.Date || today);
      setTitle(editingTx.Title || '');
      setCategory(editingTx.Category || 'Misc');
      setType(editingTx.Type || 'Expense');
      setTotalAmount(String(editingTx.TotalAmount || ''));
      setPaidBy(editingTx.PaidBy || members[0]?.Name || '');
      setSplitMode(editingTx.SplitMode || 'Equal');
      setShareM1(String(editingTx.ShareM1 ?? 0));
      setShareM2(String(editingTx.ShareM2 ?? 0));
      setShareM3(String(editingTx.ShareM3 ?? 0));
      setNotes(editingTx.Notes || '');
      setExistingReceiptUrl(editingTx.ReceiptURL || '');
    } else {
      setDate(today);
      setTitle('');
      setCategory('Hosting/Cloud');
      setType('Expense');
      setTotalAmount('');
      setPaidBy(members[0]?.Name || '');
      setSplitMode('Equal');
      setShareM1('0');
      setShareM2('0');
      setShareM3('0');
      setNotes('');
      setExistingReceiptUrl('');
    }
  }, [isOpen, editingTx, members, today]);

  const numericTotal = Number(totalAmount) || 0;
  const [eq1, eq2, eq3] = computeEqualSplit(numericTotal);

  const customSum =
    (Number(shareM1) || 0) + (Number(shareM2) || 0) + (Number(shareM3) || 0);
  const customMismatch =
    splitMode === 'Custom' && Math.abs(customSum - numericTotal) > 0.01;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setReceiptFile(null);
      return;
    }
    try {
      const payload = await fileToUploadPayload(file);
      setReceiptFile(payload);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Invalid file.');
      setReceiptFile(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (numericTotal <= 0) {
      setFormError('Total amount must be greater than zero.');
      return;
    }
    if (customMismatch) {
      setFormError(
        `Custom shares (${formatINR(customSum)}) must equal Total Amount (${formatINR(
          numericTotal
        )}).`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: editingTx?.ID,
        date,
        title: title.trim(),
        category,
        type,
        totalAmount: numericTotal,
        paidBy,
        splitMode,
        shareM1: splitMode === 'Equal' ? eq1 : Number(shareM1) || 0,
        shareM2: splitMode === 'Equal' ? eq2 : Number(shareM2) || 0,
        shareM3: splitMode === 'Equal' ? eq3 : Number(shareM3) || 0,
        receiptUrl: existingReceiptUrl,
        receiptFile,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmitting && onClose()}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            className="relative z-10 my-8 w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingTx ? 'Edit Transaction' : 'Add Transaction'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingTx
                    ? `Updating ${editingTx.ID}`
                    : 'Record a startup expense, income, or capital contribution.'}
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. AWS Production Bill"
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Total Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as TransactionType)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as TransactionCategory)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Paid By
                  </label>
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {members.map((m) => (
                      <option key={m.MemberID} value={m.Name}>
                        {m.Name} ({m.MemberID})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Split Mode */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Split Mode
                  </span>
                  <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-semibold">
                    {(['Equal', 'Custom'] as SplitMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setSplitMode(mode);
                          if (mode === 'Custom' && Number(shareM1) === 0 && numericTotal > 0) {
                            setShareM1(String(eq1));
                            setShareM2(String(eq2));
                            setShareM3(String(eq3));
                          }
                        }}
                        className={`rounded-md px-3 py-1 transition ${
                          splitMode === mode
                            ? 'bg-white text-indigo-600 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {mode === 'Equal' ? 'Equal (1/3)' : 'Custom'}
                      </button>
                    ))}
                  </div>
                </div>

                {splitMode === 'Equal' ? (
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    {[eq1, eq2, eq3].map((val, idx) => (
                      <div
                        key={members[idx]?.MemberID || idx}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2"
                      >
                        <span className="block truncate text-slate-500">
                          {members[idx]?.Name || `M${idx + 1}`}
                        </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {formatINR(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: shareM1, setter: setShareM1, idx: 0 },
                        { val: shareM2, setter: setShareM2, idx: 1 },
                        { val: shareM3, setter: setShareM3, idx: 2 },
                      ].map((item) => (
                        <div key={item.idx}>
                          <label className="mb-1 block truncate text-[11px] font-medium text-slate-600">
                            {members[item.idx]?.Name || `M${item.idx + 1}`}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.val}
                            onChange={(e) => item.setter(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-indigo-500"
                          />
                        </div>
                      ))}
                    </div>
                    <p
                      className={`text-xs font-medium ${
                        customMismatch ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      Sum: {formatINR(customSum)} / {formatINR(numericTotal)}
                      {customMismatch ? ' (must match total)' : ' (matched)'}
                    </p>
                  </div>
                )}
              </div>

              {/* Receipt Upload */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Receipt / Bill (Image or PDF, max 5 MB)
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50/30">
                  <span className="flex items-center gap-2 truncate">
                    <FileUp className="h-4 w-4 shrink-0 text-indigo-600" />
                    {receiptFile
                      ? receiptFile.name
                      : existingReceiptUrl
                      ? 'Existing receipt attached (click to replace)'
                      : 'Choose receipt file...'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {existingReceiptUrl && !receiptFile && (
                  <a
                    href={existingReceiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                  >
                    <Paperclip className="h-3 w-3" />
                    View current receipt
                  </a>
                )}
                {fileError && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {fileError}
                  </p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Invoice number, remarks..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || customMismatch}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting
                    ? 'Saving...'
                    : editingTx
                    ? 'Save Changes'
                    : 'Add Transaction'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
