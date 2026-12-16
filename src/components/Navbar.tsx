import {
  ArrowLeftRight,
  Eye,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  RefreshCw,
  Shield,
  Wallet,
} from 'lucide-react';
import type { MemberRole } from '../types';
import { IS_MOCK_MODE } from '../services/api';

export type ActiveTab = 'dashboard' | 'transactions' | 'settlements';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  role: MemberRole;
  isRefreshing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  role,
  isRefreshing,
  onRefresh,
  onLogout,
}: NavbarProps) {
  const tabs: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    { id: 'settlements', label: 'Settlements', icon: ArrowLeftRight },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                WeJAG Ledger
              </span>
              {IS_MOCK_MODE && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                  Demo Mode
                </span>
              )}
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              3-Founder Expense & Settlement Tracker
            </p>
          </div>
        </div>

        <nav className="order-3 flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1 sm:order-2 sm:w-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:flex-initial sm:text-sm ${
                  isActive
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              role === 'Admin'
                ? 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border border-slate-200 bg-slate-100 text-slate-700'
            }`}
          >
            {role === 'Admin' ? (
              <Shield className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            {role === 'Admin' ? 'Admin' : 'View Only'}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh Data"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-indigo-600' : ''}`}
            />
            <span className="hidden md:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
