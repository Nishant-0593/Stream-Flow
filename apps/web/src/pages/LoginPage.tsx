import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || !password) return;

    setError('');
    const res = await login(identifier.trim(), password);
    if (res.success) {
      navigate('/');
    } else {
      setError(res.error || 'Failed to sign in');
    }
  }

  return (
    <div className="animate-fade-in max-w-md mx-auto mt-10">
      <div className="card p-8 space-y-6 shadow-2xl border border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-lg shadow-brand-600/30">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold">Sign in to StreamFlow</h1>
            <p className="text-xs text-white/50">Enter your credentials to continue</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1" htmlFor="login-email">
              Email or Username
            </label>
            <input
              id="login-email"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="alex@example.com or alexcode"
              className="input text-sm w-full"
              autoComplete="username"
              disabled={isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input text-sm w-full"
              autoComplete="current-password"
              disabled={isLoading}
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !identifier.trim() || !password}
            className="btn-primary w-full justify-center h-10 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Signing in...</span>
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="text-white/40 text-xs text-center pt-2 border-t border-white/5">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-400 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
