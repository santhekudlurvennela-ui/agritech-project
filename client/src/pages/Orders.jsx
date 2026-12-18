import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Trash2, Truck, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getOrders, updateOrderStatus, payOrder, deleteOrder } from '../services/orderService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const SHIPPING_STEPS = [
  'Order Placed',
  'Order Accepted',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

const SHIPPING_DROPDOWN_OPTIONS = [
  { value: 'Order Accepted', label: 'Order Accepted' },
  { value: 'Processing', label: 'Processing' },
  { value: 'Packed', label: 'Packed' },
  { value: 'Shipped', label: 'Shipped' },
  { value: 'Out for Delivery', label: 'Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' }
];

const STATUS_BADGE = {
  Pending: 'warning',
  'Order Placed': 'warning',
  Accepted: 'info',
  'Order Accepted': 'info',
  Processing: 'primary',
  Packed: 'primary',
  Shipped: 'info',
  'Out for Delivery': 'warning',
  Delivered: 'success',
  Rejected: 'danger',
  Cancelled: 'secondary'
};

const STATUS_FILTER_OPTIONS = [
  { value: 'Order Placed', label: 'Order Placed' },
  { value: 'Order Accepted', label: 'Order Accepted' },
  { value: 'Processing', label: 'Processing' },
  { value: 'Packed', label: 'Packed' },
  { value: 'Shipped', label: 'Shipped' },
  { value: 'Out for Delivery', label: 'Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Cancelled', label: 'Cancelled' }
];

const normalizeStatus = (status) => {
  if (status === 'Pending') return 'Order Placed';
  if (status === 'Accepted') return 'Order Accepted';
  return status;
};

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [confirmAction, setConfirmAction] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState('');

  const fetchOrders = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError('');
        const params = { page, limit: 10 };
        if (statusFilter) params.status = statusFilter;
        if (search) params.search = search;

        const res = await getOrders(params);
        setOrders(res.data?.items || []);
        setTotalPages(res.data?.pages || 1);
      } catch (err) {
        if (!silent) setError(err.response?.data?.message || 'Failed to load orders.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, statusFilter, search]
  );

  useEffect(() => {
    fetchOrders();
    // Auto-sync order & shipping statuses every 15 seconds
    const timer = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);
      await updateOrderStatus(orderId, newStatus);
      setSuccessMsg(`Order status updated to "${newStatus}".`);
      fetchOrders(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdatingId('');
    }
  };

  const handlePay = async (orderId) => {
    try {
      const res = await payOrder(orderId);
      setSuccessMsg(`Payment completed! Transaction ID: ${res.data?.transactionId}`);
      fetchOrders(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed.');
    }
  };

  const handleConfirmed = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === 'delete') {
        await deleteOrder(confirmAction.id);
        setSuccessMsg('Order deleted.');
      } else if (confirmAction.type === 'status') {
        await updateOrderStatus(confirmAction.id, confirmAction.status);
        setSuccessMsg(`Order updated to ${confirmAction.status}.`);
      }
      setConfirmAction(null);
      fetchOrders(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
      setConfirmAction(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            {user?.role === 'farmer'
              ? 'Incoming Orders & Shipping'
              : user?.role === 'admin'
                ? 'All Platform Orders'
                : 'My Orders & Tracking'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {user?.role === 'farmer'
              ? 'Accept incoming orders and update step-by-step shipping statuses.'
              : 'Track live shipping progress and complete order payments.'}
          </p>
        </div>

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-lg flex justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-xs underline">Dismiss</button>
          </div>
        )}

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
                placeholder="Search by address, phone, or transaction ID..."
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
              placeholder="All Statuses"
            />
          </div>
        </Card>

        {loading ? (
          <div className="py-16">
            <Loader size="lg" />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Orders will appear here once customers purchase agricultural produce."
          />
        ) : (
          <Card>
            <Table
              headers={['Product', 'Customer & Delivery', 'Total', 'Payment', 'Shipping Status', 'Actions']}
              data={orders}
              renderRow={(ord) => {
                const isCustomer = ord.customer?._id === user?._id;
                const isFarmer = ord.farmer?._id === user?._id;
                const canManage = isFarmer || user?.role === 'admin';
                const currentStatus = normalizeStatus(ord.status);
                const isNewlyPlaced = currentStatus === 'Order Placed';
                const isTerminal = ['Rejected', 'Cancelled'].includes(currentStatus);
                const canUpdateShipping = canManage && !isNewlyPlaced && !isTerminal;

                return (
                  <tr key={ord._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-slate-100">{ord.product?.name || 'Product'}</p>
                      <p className="text-xs text-slate-400">
                        Qty: {ord.quantity} {ord.product?.unit || 'unit'} @ ₹{ord.unitPrice}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 space-y-1">
                      <p>Buyer: <strong>{ord.customer?.name}</strong></p>
                      <p>Farm: <strong>{ord.farmer?.farmName || ord.farmer?.name}</strong></p>
                      <p className="text-slate-400">{ord.shippingAddress} ({ord.contactPhone})</p>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-emerald-400">
                      ₹{ord.totalPrice}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <Badge variant={ord.paymentStatus === 'Paid' ? 'success' : 'warning'}>
                        {ord.paymentStatus}
                      </Badge>
                      {ord.transactionId && (
                        <p className="text-[11px] text-slate-400 font-mono mt-1">{ord.transactionId}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 space-y-1.5">
                      <Badge variant={STATUS_BADGE[currentStatus] || 'info'}>{currentStatus}</Badge>
                      <p className="text-[11px] text-slate-500">
                        Updated: {new Date(ord.statusUpdatedAt || ord.updatedAt).toLocaleString()}
                      </p>
                      {canUpdateShipping && (
                        <select
                          value={currentStatus}
                          disabled={updatingId === ord._id}
                          onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                          className="mt-1 block w-44 bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {SHIPPING_DROPDOWN_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setTrackingOrder(ord)}>
                          <Truck size={13} className="mr-1" /> Track
                        </Button>

                        {isCustomer && ord.paymentStatus === 'Unpaid' && !isTerminal && (
                          <Button variant="success" size="sm" onClick={() => handlePay(ord._id)}>
                            <CreditCard size={13} className="mr-1" /> Pay
                          </Button>
                        )}

                        {isCustomer && isNewlyPlaced && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({
                                type: 'status',
                                id: ord._id,
                                status: 'Cancelled',
                                title: 'Cancel Order?',
                                message: 'Cancel this newly placed order and restore product stock?'
                              })
                            }
                          >
                            Cancel
                          </Button>
                        )}

                        {canManage && isNewlyPlaced && (
                          <>
                            <Button
                              size="sm"
                              disabled={updatingId === ord._id}
                              onClick={() => handleStatusChange(ord._id, 'Order Accepted')}
                            >
                              Accept
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  type: 'status',
                                  id: ord._id,
                                  status: 'Rejected',
                                  title: 'Reject Order?',
                                  message: 'Rejecting this order will restore the quantity back to stock.'
                                })
                              }
                            >
                              Reject
                            </Button>
                          </>
                        )}

                        {user?.role === 'admin' && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({
                                type: 'delete',
                                id: ord._id,
                                title: 'Delete Order Record?',
                                message: 'Permanently delete this order from the database?'
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        {/* Order Tracking Timeline Modal */}
        <Modal
          isOpen={Boolean(trackingOrder)}
          onClose={() => setTrackingOrder(null)}
          title={trackingOrder ? `Order Tracking — ${trackingOrder.product?.name}` : 'Order Tracking'}
          size="md"
        >
          {trackingOrder && (
            <div className="space-y-5">
              <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300 space-y-1">
                <p>
                  Order ID: <span className="font-mono text-slate-200">{trackingOrder._id}</span>
                </p>
                <p>
                  Delivery Address: <strong>{trackingOrder.shippingAddress}</strong> ({trackingOrder.contactPhone})
                </p>
                <p>
                  Latest Status:{' '}
                  <Badge variant={STATUS_BADGE[normalizeStatus(trackingOrder.status)] || 'info'}>
                    {normalizeStatus(trackingOrder.status)}
                  </Badge>
                </p>
              </div>

              {['Rejected', 'Cancelled'].includes(trackingOrder.status) ? (
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
                  This order was <strong>{trackingOrder.status}</strong> on{' '}
                  {new Date(trackingOrder.statusUpdatedAt || trackingOrder.updatedAt).toLocaleString()}.
                </div>
              ) : (
                <div className="space-y-3">
                  {SHIPPING_STEPS.map((step, idx) => {
                    const currentIdx = SHIPPING_STEPS.indexOf(normalizeStatus(trackingOrder.status));
                    const completed = idx <= currentIdx;
                    const historyMatch = (trackingOrder.statusHistory || []).find(
                      (h) => normalizeStatus(h.status) === step
                    );

                    return (
                      <div key={step} className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center border shrink-0 ${
                            completed
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                              : 'bg-slate-800 border-slate-700 text-slate-500'
                          }`}
                        >
                          {completed ? <CheckCircle2 size={14} /> : <Clock size={12} />}
                        </div>
                        <div className="flex-1 pb-2 border-b border-slate-800/60">
                          <p
                            className={`text-sm font-semibold ${
                              completed ? 'text-slate-100' : 'text-slate-500'
                            }`}
                          >
                            {step}
                          </p>
                          {historyMatch?.updatedAt && (
                            <p className="text-[11px] text-slate-400">
                              {new Date(historyMatch.updatedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(confirmAction)}
          title={confirmAction?.title}
          message={confirmAction?.message}
          confirmText="Confirm"
          onConfirm={handleConfirmed}
          onCancel={() => setConfirmAction(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Orders;
