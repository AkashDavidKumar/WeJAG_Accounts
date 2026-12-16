import {
  ArrowLeftRight,
  BarChart3,
  Eye,
  LayoutGrid,
  LogOut,
  ReceiptText,
  RefreshCw,
  Shield,
} from 'lucide-react';
import type { MemberRole } from '../types';
import { IS_MOCK_MODE } from '../services/api';

export type ActiveTab = 'dashboard' | 'overview' | 'transactions' | 'settlements';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  role: MemberRole;
  username: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: typeof BarChart3;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText },
  { id: 'settlements', label: 'Settlements', icon: ArrowLeftRight },
];

export function Navbar({
  activeTab,
  onTabChange,
  role,
  username,
  isRefreshing,
  onRefresh,
  onLogout,
}: NavbarProps) {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#E2E0D9] md:bg-[#FAF9F6]">
        {/* Brand Header */}
        <div className="flex items-center gap-3 border-b border-[#EAE8E1] px-5 py-5">
          <img
            src="/logo.jpeg"
            alt="WeJAG Logo"
            className="h-10 w-10 rounded-2xl object-cover shadow-2xs ring-1 ring-[#DCD9D0]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-base font-bold tracking-tight text-[#1F201D]">
                WeJAG Ledger
              </span>
              {IS_MOCK_MODE && (
                <span className="rounded-full border border-[#E8D58A] bg-[#F6DF8F] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5C4305]">
                  Demo
                </span>
              )}
            </div>
            <p className="truncate text-[11px] font-medium text-[#6B6D68]">
              Startup Finance
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2 px-3.5 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'border border-[#84DEC0] bg-[#A3EBD0] text-[#123325] shadow-[0_4px_12px_-2px_rgba(102,214,174,0.45),inset_0_1px_0_rgba(255,255,255,0.75)]'
                    : 'text-[#5A5B56] hover:bg-[#ECEAE3] hover:text-[#1F201D]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom User & Actions */}
        <div className="space-y-2.5 border-t border-[#EAE8E1] p-4">
          <div
            className={`flex items-center justify-between rounded-full px-3.5 py-2 text-xs font-semibold ${
              role === 'Admin'
                ? 'border border-[#84DEC0] bg-[#D9F7EA] text-[#123325]'
                : 'border border-[#DCD9D0] bg-[#EFEDE7] text-[#454642]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {role === 'Admin' ? (
                <Shield className="h-3.5 w-3.5 shrink-0 text-[#123325]" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0 text-[#6B6D68]" />
              )}
              <span className="truncate">{username || role}</span>
            </div>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] uppercase tracking-wide">
              {role === 'Admin' ? 'Admin' : 'Viewer'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="ui-btn-secondary px-2.5 py-2 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isRefreshing ? 'animate-spin text-[#1E8E63]' : ''
                }`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="ui-btn-secondary px-2.5 py-2 text-xs hover:border-[#E5908B] hover:bg-[#F3A29E]/50 hover:text-[#691916]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E2E0D9] bg-[#FAF9F6]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.jpeg"
            alt="WeJAG Logo"
            className="h-8 w-8 rounded-xl object-cover ring-1 ring-[#DCD9D0]"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-[#1F201D]">
                WeJAG Ledger
              </span>
              {IS_MOCK_MODE && (
                <span className="rounded-full bg-[#F6DF8F] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#5C4305]">
                  Demo
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-[#6B6D68]">
              {username ? `${username} · ` : ''}
              {role === 'Admin' ? 'Admin' : 'View Only'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh Data"
            className="ui-btn-secondary p-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                isRefreshing ? 'animate-spin text-[#1E8E63]' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            className="ui-btn-secondary p-2 hover:border-[#E5908B] hover:bg-[#F3A29E]/50 hover:text-[#691916]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile App Floating Bottom Pill Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-4 right-4 z-40 flex items-center justify-around rounded-full border border-[#353732] bg-[#222320]/95 px-2 py-2 shadow-[0_14px_30px_-6px_rgba(31,32,29,0.45)] backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-label={item.label}
              title={item.label}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 ${
                isActive
                  ? 'scale-105 bg-[#A3EBD0] text-[#123325] shadow-md'
                  : 'text-[#D6D4CD] hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
            </button>
          );
        })}
      </nav>
    </>
  );
}
