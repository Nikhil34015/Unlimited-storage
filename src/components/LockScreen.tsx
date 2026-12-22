import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { getPasswordHint, setVaultPassword, verifyVaultPassword } from '../services/vaultAuth';

interface LockScreenProps {
  mode: 'setup' | 'unlock';
  onAuthenticated: () => void;
}

export function LockScreen({ mode, onAuthenticated }: LockScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hint, setHint] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const savedHint = mode === 'unlock' ? getPasswordHint() : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'setup') {
      if (password.length < 4) {
        setError('Use at least 4 characters for your vault password.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await setVaultPassword(password, hint);
        onAuthenticated();
      } catch {
        setError('Could not save password in this browser.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Enter your password to unlock.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await verifyVaultPassword(password);
      if (!ok) {
        setError('Incorrect password. Please try again.');
        setSubmitting(false);
        return;
      }
      onAuthenticated();
    } catch {
      setError('Could not verify password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FAFAFA] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F3F4F6]">
      <div className="w-full max-w-[400px] rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] p-7">
        {/* Brand */}
        <div className="flex items-center gap-2.5 mb-7">
          <span className="w-8 h-8 rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5 text-white" aria-hidden="true">
              <path
                d="M4 13.5L10 4L16 13.5H4Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path d="M4 16H16" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-display font-bold text-[19px] tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
            Vaultline
          </span>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-[#2563EB] dark:text-[#60A5FA] mb-2">
            {mode === 'setup' ? (
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            ) : (
              <Lock className="w-5 h-5" strokeWidth={1.8} />
            )}
            <span className="text-[12.5px] font-medium">
              {mode === 'setup' ? 'First-time setup' : 'Private vault locked'}
            </span>
          </div>
          <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
            {mode === 'setup' ? 'Create a new password' : 'Enter your password'}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
            {mode === 'setup'
              ? 'Set a password to protect your isolated 1 TB vault. You will be asked for this password every time you open Vaultline.'
              : 'Unlock your private vault to access saved files, folders, and app packages.'}
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label
              htmlFor="vault-password-input"
              className="block text-[12.5px] font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
            >
              {mode === 'setup' ? 'New password' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="vault-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                placeholder={mode === 'setup' ? 'Create a password' : 'Enter password'}
                className="w-full h-10 pl-3.5 pr-10 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'setup' && (
            <>
              <div>
                <label
                  htmlFor="vault-confirm-input"
                  className="block text-[12.5px] font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Confirm password
                </label>
                <input
                  id="vault-confirm-input"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  className="w-full h-10 px-3.5 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="vault-hint-input"
                  className="block text-[12.5px] font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Password hint (optional)
                </label>
                <input
                  id="vault-hint-input"
                  type="text"
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder="Something only you remember"
                  className="w-full h-10 px-3.5 text-sm rounded-lg bg-[#F9FAFB] dark:bg-[#161E2E] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
            </>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-[#DC2626] dark:text-[#F87171]">
              {error}
            </p>
          )}

          {mode === 'unlock' && savedHint && (
            <div>
              {showHint ? (
                <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Hint: {savedHint}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="text-[12.5px] text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Show password hint
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? mode === 'setup'
                ? 'Saving password…'
                : 'Unlocking…'
              : mode === 'setup'
                ? 'Set password & open vault'
                : 'Unlock vault'}
          </button>
        </form>
      </div>
    </div>
  );
}
