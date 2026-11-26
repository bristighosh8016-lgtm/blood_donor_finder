import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Droplet, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, user, unreadNotifications, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors duration-150 ${
      isActive
        ? 'text-[#C62828] border-[#C62828]'
        : 'text-[#252525]/80 border-transparent hover:text-[#C62828] hover:border-[#C62828]/40'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#252525] font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C62828]"
        >
          <span className="w-8 h-8 rounded-lg bg-[#C62828] text-white flex items-center justify-center shrink-0">
            <Droplet className="w-4 h-4 fill-current" aria-hidden="true" />
          </span>
          <span>Blood Donor Finder</span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/find-donors" className={navLinkClass}>
            Find Donors
          </NavLink>
          <NavLink to="/emergency-requests" className={navLinkClass}>
            Emergency Requests
          </NavLink>
          <NavLink to="/become-a-donor" className={navLinkClass}>
            Become a Donor
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          {isAuthenticated && user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Primary Auth / Account Action */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-4">
              <Link
                to="/dashboard#notifications"
                aria-label={`Notifications (${unreadNotifications} unread)`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#252525] hover:text-[#C62828] whitespace-nowrap shrink-0"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadNotifications > 0 && (
                  <span className="font-mono text-xs font-bold text-[#C62828] tabular-nums">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <Link
                to="/dashboard"
                className="text-sm font-medium text-[#252525] hover:text-[#C62828] whitespace-nowrap truncate max-w-[140px]"
              >
                {user.fullName}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-[#252525] border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-sm font-medium text-[#252525] hover:text-[#C62828] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#C62828] rounded-lg hover:bg-[#8E0000] transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2 rounded-lg text-[#252525] hover:bg-neutral-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#252525] hover:bg-neutral-50"
          >
            Home
          </Link>
          <Link
            to="/find-donors"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#252525] hover:bg-neutral-50"
          >
            Find Donors
          </Link>
          <Link
            to="/emergency-requests"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#252525] hover:bg-neutral-50"
          >
            Emergency Requests
          </Link>
          <Link
            to="/become-a-donor"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#252525] hover:bg-neutral-50"
          >
            Become a Donor
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#C62828] hover:bg-neutral-50"
              >
                Dashboard
              </Link>
              <Link
                to="/dashboard#notifications"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between py-2.5 px-3 rounded-lg text-sm font-medium text-[#252525] hover:bg-neutral-50"
              >
                <span>Notifications</span>
                {unreadNotifications > 0 && (
                  <span className="font-mono text-xs font-bold text-[#C62828] tabular-nums">
                    {unreadNotifications} unread
                  </span>
                )}
              </Link>
            </>
          )}
          {isAuthenticated && user?.role === 'admin' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-semibold text-[#C62828] hover:bg-neutral-50"
            >
              Admin Console
            </Link>
          )}
          <div className="pt-3 border-t border-neutral-200 flex items-center gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 px-4 text-sm font-medium text-[#252525] border border-neutral-300 rounded-lg"
              >
                Sign Out
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 px-4 text-sm font-medium text-[#252525] border border-neutral-300 rounded-lg"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 px-4 text-sm font-semibold text-white bg-[#C62828] rounded-lg"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
