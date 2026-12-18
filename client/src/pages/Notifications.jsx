import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../services/notificationService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const TYPE_BADGE = {
  order: 'primary',
  lease: 'info',
  complaint: 'warning',
  deal: 'success',
  system: 'secondary'
};

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getNotifications({ page, limit: 12 });
      setItems(res.data?.items || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setTotalPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      window.dispatchEvent(new Event('agritech-notifications-updated'));
      fetchNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark notification read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      window.dispatchEvent(new Event('agritech-notifications-updated'));
      fetchNotifications();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark all notifications read.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Notifications
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Stay updated on orders, land lease approvals, and complaint resolutions ({unreadCount} unread).
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="flex items-center gap-1.5">
              <CheckCheck size={15} />
              <span>Mark All Read</span>
            </Button>
          )}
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
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Activity alerts for your orders, leases, and tickets will show up here."
          />
        ) : (
          <Card>
            <div className="space-y-3">
              {items.map((n) => (
                <div
                  key={n._id}
                  className={`p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    n.isRead
                      ? 'bg-slate-900/40 border-slate-800/80 opacity-80'
                      : 'bg-indigo-600/10 border-indigo-500/30'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={TYPE_BADGE[n.type] || 'info'}>{n.type}</Badge>
                      <h4 className="text-sm font-bold text-slate-100">{n.title}</h4>
                      {!n.isRead && <Badge variant="primary">New</Badge>}
                    </div>
                    <p className="text-xs text-slate-300">{n.message}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!n.isRead && (
                    <Button variant="outline" size="sm" onClick={() => handleMarkRead(n._id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
