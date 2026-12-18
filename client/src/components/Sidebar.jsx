import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  ShoppingBag,
  Package,
  ClipboardList,
  MapPin,
  FileSignature,
  MessageSquareWarning,
  Bell,
  Users,
  Sprout,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/roleRedirect';

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();

  // Role-filtered navigation links
  const roleLinks = {
    user: [
      { name: 'Dashboard', path: '/customer/dashboard', icon: LayoutDashboard },
      { name: 'Marketplace', path: '/marketplace', icon: ShoppingBag },
      { name: 'My Orders', path: '/orders', icon: ClipboardList },
      { name: 'Browse Lands', path: '/lands', icon: MapPin },
      { name: 'My Lease Requests', path: '/leases', icon: FileSignature },
      { name: 'Complaints & Feedback', path: '/complaints', icon: MessageSquareWarning },
      { name: 'Notifications', path: '/notifications', icon: Bell },
      { name: 'My Profile', path: '/profile', icon: User }
    ],
    farmer: [
      { name: 'Farmer Dashboard', path: '/farmer/dashboard', icon: LayoutDashboard },
      { name: 'My Products', path: '/farmer/products', icon: Package },
      { name: 'Market Price & Demand', path: '/farmer/market-prices', icon: BarChart3 },
      { name: 'Marketplace', path: '/marketplace', icon: ShoppingBag },
      { name: 'Incoming Orders', path: '/orders', icon: ClipboardList },
      { name: 'My Land Listings', path: '/farmer/lands', icon: Sprout },
      { name: 'Browse Lands', path: '/lands', icon: MapPin },
      { name: 'Land Lease Requests', path: '/leases', icon: FileSignature },
      { name: 'Complaints & Feedback', path: '/complaints', icon: MessageSquareWarning },
      { name: 'Notifications', path: '/notifications', icon: Bell },
      { name: 'Farm Profile', path: '/profile', icon: User }
    ],
    landowner: [
      { name: 'Landowner Dashboard', path: '/landowner/dashboard', icon: LayoutDashboard },
      { name: 'My Land Listings', path: '/landowner/lands', icon: MapPin },
      { name: 'Lease Requests', path: '/leases', icon: FileSignature },
      { name: 'All Lands', path: '/lands', icon: Sprout },
      { name: 'Complaints & Feedback', path: '/complaints', icon: MessageSquareWarning },
      { name: 'Notifications', path: '/notifications', icon: Bell },
      { name: 'My Profile', path: '/profile', icon: User }
    ],
    admin: [
      { name: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { name: 'Manage Users', path: '/admin/users', icon: Users },
      { name: 'Marketplace', path: '/marketplace', icon: ShoppingBag },
      { name: 'Market Prices', path: '/farmer/market-prices', icon: BarChart3 },
      { name: 'All Orders', path: '/orders', icon: ClipboardList },
      { name: 'Land Listings', path: '/lands', icon: MapPin },
      { name: 'Lease Requests', path: '/leases', icon: FileSignature },
      { name: 'Complaints', path: '/complaints', icon: MessageSquareWarning },
      { name: 'Notifications', path: '/notifications', icon: Bell },
      { name: 'My Profile', path: '/profile', icon: User }
    ]
  };

  const links = roleLinks[user?.role] || roleLinks.user;

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 glass border-r border-slate-800 transition-transform duration-300 z-30 md:translate-x-0 overflow-y-auto ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block mb-3">
              Navigation
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/25'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {user && (
          <div className="border-t border-slate-800/80 pt-4 px-3 space-y-1">
            <p className="text-xs font-semibold text-slate-300 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 pt-1">
              {getRoleLabel(user.role)}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
