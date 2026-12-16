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
import { AnalyticsDashboardView } from './components/AnalyticsDashboardView';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { SettlementsView } from './components/SettlementsView';
import { TransactionModal } from './components/TransactionModal';
import { SettlementModal } from './components/SettlementModal';
import { ConfirmCancelModal } from './components/ConfirmCancelModal';
import { ToastContainer, type ToastMessage } from './components/Toast';

const STORAGE_TOKEN_KEY = 'wejag_ledger_token';
const STORAGE_ROLE_KEY = 'wejag_ledger_role';
const STORAGE_USER_KEY = 'wejag_ledger_username';

export function App() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem(STORAGE_TOKEN_KEY) || ''
  );
  const [role, setRole] = useState<MemberRole | null>(
    () => (localStorage.getItem(STORAGE_ROLE_KEY) as MemberRole | null) || null
  );
  const [username, setUsername] = useState<string>(
    () => localStorage.getItem(STORAGE_USER_KEY) || ''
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
        if (res.username) {
          setUsername(res.username);
          localStorage.setItem(STORAGE_USER_KEY, res.username);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch data.';
        pushToast('error', msg);
        if (msg.toLowerCase().includes('unauthorized')) {
          localStorage.removeItem(STORAGE_TOKEN_KEY);
          localStorage.removeItem(STORAGE_ROLE_KEY);
          localStorage.removeItem(STORAGE_USER_KEY);
          setToken('');
          setRole(null);
          setUsername('');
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

  const handleLogin = async (uname: string, password: string) => {
    const res = await verifyAuth(uname, password);
    localStorage.setItem(STORAGE_TOKEN_KEY, res.token);
    localStorage.setItem(STORAGE_ROLE_KEY, res.role);
    localStorage.setItem(STORAGE_USER_KEY, res.username);
    setToken(res.token);
    setRole(res.role);
    setUsername(res.username);
    pushToast('success', `Signed in as ${res.username} (${res.role}).`);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_ROLE_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    setToken('');
    setRole(null);
    setUsername('');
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
    <div className="min-h-screen bg-[#F3F2EE] md:flex">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        role={role}
        username={username}
        isRefreshing={isRefreshing}
        onRefresh={() => loadData(token, true)}
        onLogout={handleLogout}
      />

      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">
          {isInitialLoading || !data || !summary ? (
            <div className="flex flex-col items-center justify-center py-24 text-[#6B6D68]">
              <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#1E8E63]" />
              <p className="text-sm font-medium">Loading ledger data...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <AnalyticsDashboardView
                  transactions={data.transactions}
                  settlements={data.settlements}
                  summary={summary}
                  role={role}
                  onOpenAddTransaction={() => {
                    setEditingTx(null);
                    setTxModalOpen(true);
                  }}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'overview' && (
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
                  settlements={data.settlements}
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
                  onCancelSettlement={(s) =>
                    setCancelTarget({ kind: 'settlement', item: s })
                  }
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
        </div>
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
