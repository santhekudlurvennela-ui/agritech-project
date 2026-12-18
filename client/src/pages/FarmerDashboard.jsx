import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  TrendingUp,
  Boxes,
  IndianRupee,
  Clock,
  Truck,
  FileSignature,
  CloudSun,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFarmerDashboard } from '../services/farmerService';
import { getWeatherAdvisory } from '../services/weatherService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loader from '../components/Loader';
import {
  VerticalBarChart,
  StockComparisonBars,
  StatusDistributionList
} from '../components/AnalyticsCharts';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFarmerData = async () => {
      try {
        setLoading(true);
        const [dashRes, weatherRes] = await Promise.all([
          getFarmerDashboard(),
          getWeatherAdvisory()
        ]);
        setDashboard(dashRes.data);
        setWeather(weatherRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load farmer dashboard.');
      } finally {
        setLoading(false);
      }
    };
    loadFarmerData();
  }, []);

  const cards = dashboard?.cards || {};
  const charts = dashboard?.charts || {};
  const recentOrders = dashboard?.recentOrders || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header & Quick Navigation Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              {user?.farmName || `${user?.name}'s Farm`}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {user?.farmLocation || 'AgriTech Farmer Workspace'} • {user?.specialization || 'Direct Farm Commerce'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/farmer/products">
              <Button size="sm">Manage My Products</Button>
            </Link>
            <Link to="/farmer/market-prices">
              <Button variant="secondary" size="sm" className="inline-flex items-center gap-1.5">
                <BarChart3 size={14} />
                <span>Market Price &amp; Demand</span>
              </Button>
            </Link>
            <Link to="/orders">
              <Button variant="outline" size="sm">Incoming Orders</Button>
            </Link>
            <Link to="/leases">
              <Button variant="outline" size="sm">Land Lease Requests</Button>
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
        ) : (
          <>
            {/* 7 Dynamic Database KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Total Products</p>
                    <p className="text-2xl font-extrabold text-slate-100 mt-1">{cards.totalProducts ?? 0}</p>
                  </div>
                  <Package className="text-indigo-400" size={22} />
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Total Quantity Sold</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-1">{cards.totalQuantitySold ?? 0}</p>
                  </div>
                  <TrendingUp className="text-emerald-400" size={22} />
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Remaining Stock</p>
                    <p className="text-2xl font-extrabold text-sky-400 mt-1">{cards.remainingStock ?? 0}</p>
                  </div>
                  <Boxes className="text-sky-400" size={22} />
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Total Revenue Generated</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-1">₹{cards.totalRevenue ?? 0}</p>
                  </div>
                  <IndianRupee className="text-emerald-400" size={22} />
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Pending Orders</p>
                    <p className="text-2xl font-extrabold text-amber-400 mt-1">{cards.pendingOrders ?? 0}</p>
                  </div>
                  <Clock className="text-amber-400" size={22} />
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Active Orders</p>
                    <p className="text-2xl font-extrabold text-indigo-400 mt-1">{cards.activeOrders ?? 0}</p>
                  </div>
                  <Truck className="text-indigo-400" size={22} />
                </div>
              </Card>

              <Card className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Pending Land Lease Requests</p>
                    <p className="text-2xl font-extrabold text-violet-400 mt-1">{cards.pendingLeaseRequests ?? 0}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Incoming &amp; submitted lease requests awaiting action</p>
                  </div>
                  <FileSignature className="text-violet-400" size={24} />
                </div>
              </Card>
            </div>

            {/* 4 Analytics Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Monthly Revenue (₹)" subtitle="Completed sales over the last 6 months">
                <VerticalBarChart
                  data={charts.monthlyRevenue || []}
                  labelKey="label"
                  valueKey="revenue"
                  valuePrefix="₹"
                  barColor="from-indigo-500 to-violet-500"
                />
              </Card>

              <Card title="Product-wise Sales (₹)" subtitle="Revenue contribution per agricultural product">
                <VerticalBarChart
                  data={(charts.productSales || []).map((p) => ({ label: p.name, value: p.revenue }))}
                  labelKey="label"
                  valueKey="value"
                  valuePrefix="₹"
                  barColor="from-emerald-500 to-teal-400"
                />
              </Card>

              <Card title="Sold vs Remaining Stock" subtitle="Inventory depletion across your products">
                <StockComparisonBars products={charts.productSales || []} />
              </Card>

              <Card title="Order Status Distribution" subtitle="Breakdown of incoming customer orders">
                <StatusDistributionList items={charts.orderStatusDistribution || []} />
              </Card>
            </div>

            {/* Recent Incoming Orders & Weather Advisory */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card
                className="lg:col-span-2"
                title="Recent Incoming Orders"
                subtitle="Accept orders and update shipping progress"
                footer={
                  <Link to="/orders" className="text-xs font-semibold text-indigo-400 hover:underline">
                    Open Order Management →
                  </Link>
                }
              >
                {recentOrders.length === 0 ? (
                  <p className="text-sm text-slate-400">No incoming orders yet.</p>
                ) : (
                  <div className="space-y-3">
                    {recentOrders.map((ord) => (
                      <div key={ord._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/50 border border-slate-800">
                        <div>
                          <p className="text-sm font-semibold text-slate-100">
                            {ord.product?.name} ({ord.quantity} {ord.product?.unit})
                          </p>
                          <p className="text-xs text-slate-400">
                            Buyer: {ord.customer?.name} • ₹{ord.totalPrice}
                          </p>
                        </div>
                        <Badge variant={['Pending', 'Order Placed'].includes(ord.status) ? 'warning' : 'success'}>
                          {ord.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Farm Weather Advisory" subtitle="Open-Meteo live field insight">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
                      <CloudSun size={24} />
                    </div>
                    <div>
                      <p className="text-base font-bold text-slate-100">{weather?.condition || 'Advisory'}</p>
                      {weather?.available && (
                        <p className="text-xs text-slate-400">
                          {weather.temperatureC}°C • Humidity {weather.humidityPercent}% • Wind {weather.windKmh} km/h
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                    {weather?.advisory || 'Weather advisory unavailable.'}
                  </p>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default FarmerDashboard;
