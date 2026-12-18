import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Tag, Leaf, ClipboardList, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProducts } from '../services/productService';
import { getOrders } from '../services/orderService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const ORDER_BADGE = {
  Pending: 'warning',
  Accepted: 'info',
  Shipped: 'primary',
  Delivered: 'success',
  Rejected: 'danger',
  Cancelled: 'secondary'
};

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [deals, setDeals] = useState([]);
  const [surplus, setSurplus] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [dealsRes, surplusRes, ordersRes] = await Promise.all([
          getProducts({ dealType: 'any_deal', availableOnly: 'true', limit: 4 }),
          getProducts({ isSurplus: 'true', availableOnly: 'true', limit: 4 }),
          getOrders({ page: 1, limit: 5 })
        ]);
        setDeals(dealsRes.data?.items || []);
        setSurplus(surplusRes.data?.items || []);
        setOrders(ordersRes.data?.items || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Welcome, {user?.name}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Explore direct-from-farm produce, daily &amp; weekly deals, and surplus harvests.
            </p>
          </div>
          <Link to="/marketplace">
            <Button className="flex items-center space-x-2">
              <ShoppingBag size={16} />
              <span>Browse Marketplace</span>
            </Button>
          </Link>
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
        ) : (
          <>
            {/* Quick Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Deals</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{deals.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
                    <Tag size={22} />
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Surplus Highlights</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{surplus.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <Leaf size={22} />
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Recent Orders</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{orders.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                    <ClipboardList size={22} />
                  </div>
                </div>
              </Card>
            </div>

            {/* Active Deals & Recent Orders */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card
                title="Featured Daily & Weekly Deals"
                subtitle="Discounted produce directly from verified farmers"
                footer={
                  <Link to="/marketplace?dealType=any_deal" className="text-xs font-semibold text-indigo-400 hover:underline inline-flex items-center gap-1">
                    View all deals <ArrowRight size={14} />
                  </Link>
                }
              >
                {deals.length === 0 ? (
                  <EmptyState title="No active deals" description="Check back soon for new farmer discounts." />
                ) : (
                  <div className="space-y-3">
                    {deals.map((item) => (
                      <div key={item._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50 border border-slate-800">
                        <div>
                          <p className="text-sm font-semibold text-slate-100">{item.name}</p>
                          <p className="text-xs text-slate-400">
                            {item.farmer?.farmName || item.farmer?.name} • {item.quantity} {item.unit} left
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant="warning">{item.dealType.toUpperCase()} -{item.discountPercent}%</Badge>
                          <p className="text-sm font-bold text-emerald-400 mt-1">
                            ₹{(item.price * (1 - item.discountPercent / 100)).toFixed(2)}/{item.unit}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title="My Recent Orders"
                subtitle="Track order approvals and payment status"
                footer={
                  <Link to="/orders" className="text-xs font-semibold text-indigo-400 hover:underline inline-flex items-center gap-1">
                    Manage all orders <ArrowRight size={14} />
                  </Link>
                }
              >
                {orders.length === 0 ? (
                  <EmptyState title="No orders placed yet" description="Visit the marketplace to place your first farm order." />
                ) : (
                  <div className="space-y-3">
                    {orders.map((ord) => (
                      <div key={ord._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50 border border-slate-800">
                        <div>
                          <p className="text-sm font-semibold text-slate-100">{ord.product?.name || 'Product'}</p>
                          <p className="text-xs text-slate-400">
                            Qty: {ord.quantity} • Total: ₹{ord.totalPrice}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={ord.paymentStatus === 'Paid' ? 'success' : 'warning'}>
                            {ord.paymentStatus}
                          </Badge>
                          <Badge variant={ORDER_BADGE[ord.status] || 'info'}>{ord.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CustomerDashboard;
