import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { IS_MOCK_MODE } from '../services/api';

interface LoginScreenProps {
  onLogin: (username: string, password: string) => Promise<void>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F3F2EE] px-4 py-12">
      {/* Soft mint ambient glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#A3EBD0]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#E4E2DB]/80 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="ui-card relative z-10 w-full max-w-md overflow-hidden"
      >
        {/* Top brand header */}
        <div className="border-b border-[#EAE8E2] bg-[#FAF9F6] px-8 py-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.jpeg"
              alt="WeJAG Logo"
              className="h-12 w-12 rounded-2xl object-cover shadow-xs ring-1 ring-[#DCD9D0]"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1F201D]">
                WeJAG Ledger
              </h1>
              <p className="text-xs font-medium text-[#6B6D68]">
                Startup Account &amp; Expense Management
              </p>
            </div>
          </div>
        </div>

        {/* Form body */}
        <div className="px-8 py-6">
          <div className="mb-5 flex items-center gap-2 text-xs font-medium text-[#6B6D68]">
            <ShieldCheck className="h-4 w-4 text-[#1E8E63]" />
            Sign in with your team credentials to continue
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A5B56]"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  autoFocus
                  disabled={isSubmitting}
                  className="ui-input py-2.5 pl-10 pr-3.5 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A5B56]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#868882]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  className="ui-input py-2.5 pl-10 pr-10 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#868882] hover:text-[#1F201D]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-full border border-[#E5908B] bg-[#F3A29E]/85 px-4 py-2 text-xs font-semibold text-[#691916]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !username.trim() || !password}
              className="ui-btn-primary mt-2 w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {IS_MOCK_MODE && (
            <div className="mt-6 rounded-2xl border border-[#E8D58A] bg-[#F6DF8F]/55 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#5C4305]">
                <Sparkles className="h-3.5 w-3.5 text-[#8A650A]" />
                Demo Mode Active
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[#6B500B]">
                <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">
                  VITE_API_URL
                </code>{' '}
                is empty. Click a role below to auto-fill:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUsername('admin');
                    setPassword('admin123');
                  }}
                  className="rounded-full border border-[#DCD9D0] bg-white px-3 py-1 text-xs font-medium text-[#1F201D] shadow-2xs transition hover:bg-[#FAF9F6]"
                >
                  Admin: <span className="font-mono font-semibold">admin / admin123</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUsername('founder2');
                    setPassword('view123');
                  }}
                  className="rounded-full border border-[#DCD9D0] bg-white px-3 py-1 text-xs font-medium text-[#1F201D] shadow-2xs transition hover:bg-[#FAF9F6]"
                >
                  Viewer: <span className="font-mono font-semibold">founder2 / view123</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
