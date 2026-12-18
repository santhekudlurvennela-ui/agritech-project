import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Package, MapPin, ClipboardList, MessageSquareWarning, IndianRupee } from 'lucide-react';
import { getAdminStats } from '../services/adminService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Loader from '../components/Loader';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const res = await getAdminStats();
        setStats(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load admin statistics.');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Administrator Dashboard
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Monitor users, marketplace listings, land leases, orders, and user complaints.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/admin/users">
              <Button>Manage Users</Button>
            </Link>
            <Link to="/complaints">
              <Button variant="outline">Review Complaints</Button>
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : stats && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Registered Users</p>
                    <p className="text-3xl font-extrabold text-slate-100 mt-1">{stats.users.total}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {stats.users.farmers} Farmers • {stats.users.customers} Customers • {stats.users.landowners} Owners
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                    <Users size={24} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Products Listed</p>
                    <p className="text-3xl font-extrabold text-slate-100 mt-1">{stats.products.total}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {stats.products.deals} Active Deals • {stats.products.surplus} Surplus
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <Package size={24} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Agricultural Lands</p>
                    <p className="text-3xl font-extrabold text-slate-100 mt-1">{stats.lands.total}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {stats.lands.available} Available • {stats.leases.total} Lease Requests
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
                    <MapPin size={24} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Total Orders</p>
                    <p className="text-3xl font-extrabold text-slate-100 mt-1">{stats.orders.total}</p>
                    <p className="text-xs text-slate-400 mt-1">{stats.orders.pending} Pending Approval</p>
                  </div>
                  <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400">
                    <ClipboardList size={24} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Order Volume</p>
                    <p className="text-3xl font-extrabold text-emerald-400 mt-1">₹{stats.orders.revenue}</p>
                    <p className="text-xs text-slate-400 mt-1">Across active marketplace orders</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <IndianRupee size={24} />
                  </div>
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Open Complaints</p>
                    <p className="text-3xl font-extrabold text-amber-400 mt-1">{stats.complaints.open}</p>
                    <p className="text-xs text-slate-400 mt-1">Tickets awaiting resolution</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
                    <MessageSquareWarning size={24} />
                  </div>
                </div>
              </Card>
            </div>

            <Card title="Quick Platform Management" subtitle="Jump directly to administrative modules">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Link to="/admin/users">
                  <Button variant="secondary" className="w-full">Users Directory</Button>
                </Link>
                <Link to="/marketplace">
                  <Button variant="secondary" className="w-full">All Products</Button>
                </Link>
                <Link to="/orders">
                  <Button variant="secondary" className="w-full">All Orders</Button>
                </Link>
                <Link to="/complaints">
                  <Button variant="secondary" className="w-full">Complaints Queue</Button>
                </Link>
              </div>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
