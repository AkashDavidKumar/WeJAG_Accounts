import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileUp,
  IndianRupee,
  Loader2,
  Paperclip,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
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

const PRESET_CATEGORIES: TransactionCategory[] = [
  'Hosting/Cloud',
  'Domains',
  'Software/Tools',
  'Marketing',
  'Legal',
  'Hardware',
  'Misc',
  'Others',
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
  const [category, setCategory] = useState<string>('Hosting/Cloud');
  const [customCategory, setCustomCategory] = useState('');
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
      const isPreset = PRESET_CATEGORIES.includes(
        editingTx.Category as TransactionCategory
      );
      if (isPreset && editingTx.Category !== 'Others') {
        setCategory(editingTx.Category);
        setCustomCategory('');
      } else {
        setCategory('Others');
        setCustomCategory(
          editingTx.Category === 'Others' ? '' : editingTx.Category || ''
        );
      }
      setType(editingTx.Type || 'Expense');
      setTotalAmount(String(editingTx.TotalAmount || ''));
      setPaidBy(
        editingTx.PaidBy ||
          (editingTx.Type === 'Income' ? '' : members[0]?.Name || '')
      );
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
      setCustomCategory('');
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

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'Income') {
      if (members.some((m) => m.Name === paidBy)) {
        setPaidBy('');
      }
    } else {
      if (!members.some((m) => m.Name === paidBy)) {
        setPaidBy(members[0]?.Name || '');
      }
    }
  };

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
    if (!paidBy.trim()) {
      setFormError(
        type === 'Income'
          ? 'Please enter who paid / income source.'
          : 'Please select who paid.'
      );
      return;
    }
    if (category === 'Others' && !customCategory.trim()) {
      setFormError('Please specify the custom category name.');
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

    const finalCategory =
      category === 'Others' ? customCategory.trim() : category;

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: editingTx?.ID,
        date,
        title: title.trim(),
        category: finalCategory,
        type,
        totalAmount: numericTotal,
        paidBy: paidBy.trim(),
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
      setFormError(
        err instanceof Error ? err.message : 'Failed to save transaction.'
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
            className="ui-card relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
          >
            {/* Fixed Modal Header */}
            <div className="flex items-center justify-between border-b border-[#EAE8E1] bg-[#FAF9F6] px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#1F201D] sm:text-lg">
                  {editingTx ? 'Edit Transaction' : 'New Transaction'}
                </h3>
                <p className="text-xs text-[#6B6D68]">
                  {editingTx
                    ? `Updating record ${editingTx.ID}`
                    : 'Record a startup expense, client income, or capital contribution.'}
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

            {/* Scrollable Form Body */}
            <form
              id="transaction-form"
              onSubmit={handleSubmit}
              className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
            >
              {/* Transaction Type Segmented Control */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                  Transaction Type
                </label>
                <div className="ui-pill-track grid grid-cols-3 gap-1">
                  {TYPES.map((t) => {
                    const active = type === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleTypeChange(t)}
                        className={`rounded-full px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                          active
                            ? 'bg-[#A3EBD0] text-[#123325] shadow-xs'
                            : 'text-[#5A5B56] hover:text-[#1F201D]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title + Amount + Date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Title / Description <span className="text-[#C74B45]">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      type === 'Income'
                        ? 'e.g. Client Retainer Invoice #04'
                        : 'e.g. AWS Production Bill'
                    }
                    required
                    className="ui-input px-3.5 py-2.5"
                  />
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

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Total Amount (₹) <span className="text-[#C74B45]">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(e.target.value)}
                      placeholder="0.00"
                      required
                      className="ui-input py-2.5 pl-9 pr-3.5 font-mono font-medium"
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="ui-input px-3.5 py-2.5"
                  >
                    {PRESET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Paid By (Text Input for Income, Dropdown for Expense / Capital) */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                    {type === 'Income'
                      ? 'Received From / Paid By'
                      : 'Paid By (Founder)'}{' '}
                    <span className="text-[#C74B45]">*</span>
                  </label>
                  {type === 'Income' ? (
                    <div className="relative">
                      <UserCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
                      <input
                        type="text"
                        value={paidBy}
                        onChange={(e) => setPaidBy(e.target.value)}
                        placeholder="e.g. Client Name, Stripe, Grant"
                        required
                        className="ui-input py-2.5 pl-9 pr-3.5"
                      />
                    </div>
                  ) : (
                    <select
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      className="ui-input px-3.5 py-2.5"
                    >
                      {members.map((m) => (
                        <option key={m.MemberID} value={m.Name}>
                          {m.Name} ({m.MemberID})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Dynamic Custom Category Input when "Others" is selected */}
                {category === 'Others' && (
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#176846]">
                      Specify Other Category <span className="text-[#C74B45]">*</span>
                    </label>
                    <div className="relative">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E8E63]" />
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="e.g. Travel, Office Supplies, Freelancer"
                        required
                        autoFocus
                        className="ui-input border-[#84DEC0] bg-[#D9F7EA]/30 py-2.5 pl-9 pr-3.5"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Split Mode */}
              <div className="rounded-2xl border border-[#E4E2DC] bg-[#F8F7F4] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5A5B56]">
                    Split Allocation
                  </span>
                  <div className="ui-pill-track flex text-xs font-semibold">
                    {(['Equal', 'Custom'] as SplitMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setSplitMode(mode);
                          if (
                            mode === 'Custom' &&
                            Number(shareM1) === 0 &&
                            numericTotal > 0
                          ) {
                            setShareM1(String(eq1));
                            setShareM2(String(eq2));
                            setShareM3(String(eq3));
                          }
                        }}
                        className={`rounded-full px-3.5 py-1 transition ${
                          splitMode === mode
                            ? 'bg-[#A3EBD0] text-[#123325] shadow-2xs'
                            : 'text-[#5A5B56] hover:text-[#1F201D]'
                        }`}
                      >
                        {mode === 'Equal' ? 'Equal (1/3)' : 'Custom'}
                      </button>
                    ))}
                  </div>
                </div>

                {splitMode === 'Equal' ? (
                  <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                    {[eq1, eq2, eq3].map((val, idx) => (
                      <div
                        key={members[idx]?.MemberID || idx}
                        className="rounded-2xl border border-[#E4E2DC] bg-white px-2.5 py-2.5 shadow-2xs"
                      >
                        <span className="block truncate text-[11px] font-medium text-[#6B6D68]">
                          {members[idx]?.Name || `M${idx + 1}`}
                        </span>
                        <span className="mt-0.5 block font-mono text-sm font-semibold text-[#1F201D]">
                          {formatINR(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { val: shareM1, setter: setShareM1, idx: 0 },
                        { val: shareM2, setter: setShareM2, idx: 1 },
                        { val: shareM3, setter: setShareM3, idx: 2 },
                      ].map((item) => (
                        <div key={item.idx}>
                          <label className="mb-1 block truncate text-[11px] font-medium text-[#5A5B56]">
                            {members[item.idx]?.Name || `M${item.idx + 1}`}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.val}
                            onChange={(e) => item.setter(e.target.value)}
                            className="ui-input bg-white px-3 py-2 font-mono text-xs"
                          />
                        </div>
                      ))}
                    </div>
                    <p
                      className={`text-xs font-semibold ${
                        customMismatch ? 'text-[#9B2C27]' : 'text-[#176846]'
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
                <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                  Receipt / Bill (Image or PDF, max 5 MB)
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-[#C8C7C1] bg-[#F8F7F4] px-4 py-3 text-xs text-[#5A5B56] transition hover:border-[#63D4AB] hover:bg-[#D9F7EA]/30">
                  <span className="flex items-center gap-2.5 truncate">
                    <FileUp className="h-4 w-4 shrink-0 text-[#1E8E63]" />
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
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#176846] hover:underline"
                  >
                    <Paperclip className="h-3 w-3" />
                    View current receipt
                  </a>
                )}
                {fileError && (
                  <p className="mt-1 text-xs font-semibold text-[#9B2C27]">
                    {fileError}
                  </p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2B2C28]">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Invoice number, remarks..."
                  className="ui-input px-3.5 py-2"
                />
              </div>

              {formError && (
                <div className="rounded-full border border-[#E5908B] bg-[#F3A29E]/80 px-4 py-2 text-xs font-semibold text-[#691916]">
                  {formError}
                </div>
              )}
            </form>

            {/* Fixed Modal Footer */}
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
                form="transaction-form"
                disabled={isSubmitting || customMismatch}
                className="ui-btn-primary"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting
                  ? 'Saving...'
                  : editingTx
                  ? 'Save Changes'
                  : 'Add Transaction'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
