import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Loader2, X } from 'lucide-react';

interface ConfirmCancelModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  isSubmitting: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmCancelModal({
  isOpen,
  title,
  description,
  isSubmitting,
  onConfirm,
  onClose,
}: ConfirmCancelModalProps) {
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
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="ui-card relative z-10 w-full max-w-md p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#E5908B] bg-[#F3A29E]/70 text-[#691916]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1F201D]">{title}</h3>
                  <p className="mt-1 text-sm text-[#6B6D68]">{description}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-full p-1 text-[#6B6D68] hover:bg-[#EAE8E1] hover:text-[#1F201D] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="ui-btn-secondary"
              >
                Keep Active
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onConfirm}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5908B] bg-[#F3A29E] px-5 py-2 text-sm font-semibold text-[#691916] shadow-xs transition hover:bg-[#EC908B] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
