import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AppData,
  MemberRole,
  Settlement,
  SettlementInput,
  Transaction,
  TransactionInput,
  TransferSuggestion,
} from './types';
import {
  addSettlement,
  addTransaction,
  cancelSettlement,
  cancelTransaction,
  fetchAllData,
  updateTransaction,
  verifyAuth,
} from './services/api';
import { calculateFinancialSummary } from './utils/finance';
import { LoginScreen } from './components/LoginScreen';
import { Navbar, type ActiveTab } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { SettlementsView } from './components/SettlementsView';
import { TransactionModal } from './components/TransactionModal';
import { SettlementModal } from './components/SettlementModal';
import { ConfirmCancelModal } from './components/ConfirmCancelModal';
import { ToastContainer, type ToastMessage } from './components/Toast';

const STORAGE_TOKEN_KEY = 'wejag_ledger_token';
const STORAGE_ROLE_KEY = 'wejag_ledger_role';

export function App() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem(STORAGE_TOKEN_KEY) || ''
  );
  const [role, setRole] = useState<MemberRole | null>(
    () => (localStorage.getItem(STORAGE_ROLE_KEY) as MemberRole | null) || null
  );

  const [data, setData] = useState<AppData | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [settlementModalOpen, setSettlementModalOpen] = useState(false);
  const [prefillTransfer, setPrefillTransfer] =
    useState<TransferSuggestion | null>(null);

  const [cancelTarget, setCancelTarget] = useState<
    { kind: 'tx'; item: Transaction } | { kind: 'settlement'; item: Settlement } | null
  >(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const pushToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadData = useCallback(
    async (authToken: string, silent = false) => {
      if (!silent) setIsInitialLoading(true);
      setIsRefreshing(true);
      try {
        const res = await fetchAllData(authToken);
        setData(res.data);
        setRole(res.role);
        localStorage.setItem(STORAGE_ROLE_KEY, res.role);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch data.';
        pushToast('error', msg);
        if (msg.toLowerCase().includes('unauthorized')) {
          localStorage.removeItem(STORAGE_TOKEN_KEY);
          localStorage.removeItem(STORAGE_ROLE_KEY);
          setToken('');
          setRole(null);
          setData(null);
        }
      } finally {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    if (token) {
      loadData(token);
    }
  }, [token, loadData]);

  const handleLogin = async (passcode: string) => {
    const res = await verifyAuth(passcode);
    const clean = passcode.trim();
    localStorage.setItem(STORAGE_TOKEN_KEY, clean);
    localStorage.setItem(STORAGE_ROLE_KEY, res.role);
    setToken(clean);
    setRole(res.role);
    pushToast('success', `Signed in as ${res.role}.`);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_ROLE_KEY);
    setToken('');
    setRole(null);
    setData(null);
    setActiveTab('dashboard');
  };

  const summary = useMemo(() => {
    if (!data) return null;
    return calculateFinancialSummary(
      data.members,
      data.transactions,
      data.settlements
    );
  }, [data]);

  const handleSaveTransaction = async (input: TransactionInput) => {
    if (input.id) {
      await updateTransaction(token, input);
      pushToast('success', 'Transaction updated.');
    } else {
      await addTransaction(token, input);
      pushToast('success', 'Transaction added.');
    }
    await loadData(token, true);
  };

  const handleSaveSettlement = async (input: SettlementInput) => {
    await addSettlement(token, input);
    pushToast('success', 'Settlement recorded.');
    await loadData(token, true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      if (cancelTarget.kind === 'tx') {
        await cancelTransaction(token, cancelTarget.item.ID);
        pushToast('success', 'Transaction cancelled.');
      } else {
        await cancelSettlement(token, cancelTarget.item.ID);
        pushToast('success', 'Settlement cancelled.');
      }
      setCancelTarget(null);
      await loadData(token, true);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Failed to cancel record.'
      );
    } finally {
      setIsCancelling(false);
    }
  };

  if (!token || !role) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        role={role}
        isRefreshing={isRefreshing}
        onRefresh={() => loadData(token, true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {isInitialLoading || !data || !summary ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading ledger data...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                summary={summary}
                role={role}
                onQuickSettle={(tr) => {
                  setPrefillTransfer(tr);
                  setSettlementModalOpen(true);
                }}
                onOpenAddTransaction={() => {
                  setEditingTx(null);
                  setTxModalOpen(true);
                }}
              />
            )}

            {activeTab === 'transactions' && (
              <TransactionsView
                transactions={data.transactions}
                role={role}
                onAdd={() => {
                  setEditingTx(null);
                  setTxModalOpen(true);
                }}
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setTxModalOpen(true);
                }}
                onCancel={(tx) => setCancelTarget({ kind: 'tx', item: tx })}
              />
            )}

            {activeTab === 'settlements' && (
              <SettlementsView
                settlements={data.settlements}
                role={role}
                onAdd={() => {
                  setPrefillTransfer(null);
                  setSettlementModalOpen(true);
                }}
                onCancel={(s) => setCancelTarget({ kind: 'settlement', item: s })}
              />
            )}
          </>
        )}
      </main>

      {role === 'Admin' && data && (
        <>
          <TransactionModal
            isOpen={txModalOpen}
            members={data.members}
            editingTx={editingTx}
            onClose={() => setTxModalOpen(false)}
            onSubmit={handleSaveTransaction}
          />

          <SettlementModal
            isOpen={settlementModalOpen}
            members={data.members}
            prefillTransfer={prefillTransfer}
            onClose={() => setSettlementModalOpen(false)}
            onSubmit={handleSaveSettlement}
          />

          <ConfirmCancelModal
            isOpen={Boolean(cancelTarget)}
            title={
              cancelTarget?.kind === 'tx'
                ? 'Cancel Transaction?'
                : 'Cancel Settlement?'
            }
            description={
              cancelTarget?.kind === 'tx'
                ? `This will mark "${cancelTarget.item.Title}" as Cancelled and exclude it from all balance calculations.`
                : cancelTarget
                ? `This will mark the settlement from ${cancelTarget.item.FromMember} to ${cancelTarget.item.ToMember} as Cancelled.`
                : ''
            }
            isSubmitting={isCancelling}
            onConfirm={handleConfirmCancel}
            onClose={() => setCancelTarget(null)}
          />
        </>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
