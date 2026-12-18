import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications } from '../services/notificationService';
import { getDashboardPathByRole, getRoleLabel } from '../utils/roleRedirect';
import { LogOut, User as UserIcon, Menu, Bell, Sprout } from 'lucide-react';
import Button from './Button';
import Badge from './Badge';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = async () => {
    if (!user) return;
    try {
      const res = await getNotifications({ page: 1, limit: 1 });
      setUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // Ignore background bell fetch errors
    }
  };

  useEffect(() => {
    loadUnreadCount();
    const handler = () => loadUnreadCount();
    window.addEventListener('agritech-notifications-updated', handler);
    return () => window.removeEventListener('agritech-notifications-updated', handler);
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass border-b border-slate-800 sticky top-0 z-40 px-4 sm:px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        {user && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle Menu"
            className="md:hidden text-slate-400 hover:text-slate-100 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Menu size={20} />
          </button>
        )}
        <Link
          to={user ? getDashboardPathByRole(user.role) : '/login'}
          className="flex items-center space-x-2"
        >
          <div className="p-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
            <Sprout size={20} />
          </div>
          <span className="text-xl font-extrabold bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent tracking-tight">
            AgriTech
          </span>
        </Link>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4">
        {user ? (
          <>
            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-slate-300 hover:text-indigo-400 hover:bg-slate-800/70 transition-colors"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex items-center space-x-2 text-sm text-slate-300 hover:text-indigo-400 transition-colors"
            >
              <div className="h-8 w-8 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <UserIcon size={16} />
              </div>
              <div className="hidden sm:flex items-center space-x-2">
                <span className="font-semibold">{user.name}</span>
                <Badge variant="primary">{getRoleLabel(user.role)}</Badge>
              </div>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-1.5 border-slate-700 text-slate-300 hover:bg-slate-800/80"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <div className="space-x-3">
            <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors">
              Login
            </Link>
            <Link to="/register">
              <Button size="sm">Register</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
