import React, { useState, useEffect, useRef } from 'react';
import { X, Lock } from 'lucide-react';
import { verifyEditorCredentials } from '../utils/auth';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (username: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setPassword('');
      setTimeout(() => usernameInputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const ok = await verifyEditorCredentials(username, password);
      if (ok) {
        const cleanUser = username.trim();
        setPassword('');
        onSuccess(cleanUser);
      } else {
        setError('Invalid username or password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-login-title"
        className="w-full max-w-sm bg-[#121212] border border-[#262626] rounded-2xl overflow-hidden shadow-2xl text-[#f5f5f5] font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#222222]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-white" />
            <h2 id="editor-login-title" className="text-sm font-semibold text-white">
              Editor Sign In
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-8 h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#282828] text-[#888888] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-[#888888] leading-relaxed">
            Sign in to add or edit dishes, import records, and modify Data Lab presets or palettes.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="login-username" className="text-[11px] text-[#888888] block">
              Account
            </label>
            <input
              ref={usernameInputRef}
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#262626] text-xs text-white focus:outline-none focus:border-white transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-[11px] text-[#888888] block">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0a0a0a] border border-[#262626] text-xs text-white focus:outline-none focus:border-white transition-colors"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#181818] text-xs text-[#888888] hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-white text-black hover:bg-[#eaeaea] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Checking...' : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
