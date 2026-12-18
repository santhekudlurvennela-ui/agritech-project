import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, UserX, UserCheck, Trash2 } from 'lucide-react';
import { getAllUsers, toggleUserStatus, deleteUser } from '../services/adminService';
import { getRoleLabel } from '../utils/roleRedirect';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const ROLE_OPTIONS = [
  { value: 'user', label: 'Customers' },
  { value: 'farmer', label: 'Farmers' },
  { value: 'landowner', label: 'Landowners' },
  { value: 'admin', label: 'Admins' }
];

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      const res = await getAllUsers(params);
      setUsers(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggle = async (id) => {
    try {
      await toggleUserStatus(id);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle user status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget._id);
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user.');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            User Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor registered farmers, customers, and landowners across AgriTech.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, email, or farm name..."
              />
            </div>
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              options={ROLE_OPTIONS}
              placeholder="All Roles"
            />
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Try clearing the search or role filter." />
        ) : (
          <Card>
            <Table
              headers={['User', 'Role', 'Farm / Location', 'Status', 'Actions']}
              data={users}
              renderRow={(u) => (
                <tr key={u._id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-100">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={u.role === 'admin' ? 'warning' : 'primary'}>
                      {getRoleLabel(u.role)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-300">
                    {u.farmName ? <p className="font-medium">{u.farmName}</p> : null}
                    <p className="text-slate-400">{u.farmLocation || u.address || '—'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={u.isActive ? 'success' : 'danger'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    {u.role === 'admin' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <ShieldCheck size={14} className="text-amber-400" /> Protected
                      </span>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggle(u._id)}
                          title={u.isActive ? 'Suspend Account' : 'Activate Account'}
                        >
                          {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setDeleteTarget(u)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Delete User Account?"
          message={`Permanently delete ${deleteTarget?.name} (${deleteTarget?.email})?`}
          confirmText="Delete"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default AdminUsers;
