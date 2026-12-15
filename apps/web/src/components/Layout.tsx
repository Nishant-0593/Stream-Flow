import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { resolveMediaUrl } from '../services/api';

export default function Layout() {
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    navigate('/');
  }

  const avatar = resolveMediaUrl(user?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username || 'user'}`;

  return (
    <div className="min-h-dvh flex flex-col bg-surface-900 text-white">
      <header className="sticky top-0 z-50 bg-surface-900/95 backdrop-blur border-b border-white/5">
        <div className="max-w-screen-2xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 bg-gradient-to-tr from-brand-600 to-rose-500 rounded-xl flex items-center justify-center shadow-lg shadow-brand-600/30 group-hover:scale-105 transition-transform">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight leading-tight hidden sm:block">
                Stream<span className="text-brand-500">Flow</span>
              </span>
            </div>
          </Link>
          <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-auto flex gap-2">
            <div className="relative flex-1">
              <input
                id="header-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos, creators, tech, tutorials..."
                className="input w-full h-10 pl-10 pr-4 text-sm bg-white/5 hover:bg-white/10 focus:bg-white/10 rounded-full border border-white/10 transition-all"
              />
              <svg
                className="w-4 h-4 text-white/40 absolute left-3.5 top-3 pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <button
              type="submit"
              className="btn-secondary h-10 px-4 rounded-full flex items-center gap-1.5 text-sm"
              aria-label="Search"
            >
              Search
            </button>
          </form>
          <nav className="flex items-center gap-3 ml-auto shrink-0">
            <Link
              to="/upload"
              className="btn-secondary h-10 px-3.5 rounded-full flex items-center gap-2 text-sm font-medium hover:bg-white/15 transition-colors"
            >
              <svg className="w-4 h-4 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">Upload</span>
            </Link>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-brand-500/50 transition-all"
                  aria-label="User menu"
                >
                  <img
                    src={avatar}
                    alt={user.displayName}
                    className="w-8 h-8 rounded-full object-cover border border-white/15 bg-white/10"
                  />
                </button>

                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 card p-2 shadow-2xl border border-white/10 backdrop-blur-xl z-50 animate-fade-in"
                    onClick={() => setMenuOpen(false)}
                  >
                    <div className="px-3 py-2 border-b border-white/10 mb-1">
                      <p className="font-semibold text-sm truncate">{user.displayName}</p>
                      <p className="text-xs text-white/50 truncate">@{user.username}</p>
                    </div>
                    <Link
                      to={`/channel/${user.username}`}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      My Channel
                    </Link>
                    <Link
                      to={`/channel/${user.username}?edit=1`}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Profile
                    </Link>
                    <Link
                      to="/upload"
                      className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      Upload Video
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn-primary h-10 px-4 rounded-full text-sm font-medium">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-4 sm:px-6 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-white/5 py-6 text-center text-white/40 text-xs flex flex-col items-center gap-2">
        <div>© {new Date().getFullYear()} StreamFlow. Video streaming platform.</div>
      </footer>
    </div>
  );
}
