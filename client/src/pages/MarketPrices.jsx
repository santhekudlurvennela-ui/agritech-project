import React, { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BellPlus,
  Trash2,
  Calculator,
  Info,
  Award
} from 'lucide-react';
import {
  getMarketPrices,
  compareCropMarkets,
  evaluateSellingPrice,
  getMyPriceAlerts,
  upsertPriceAlert,
  deletePriceAlert
} from '../services/marketService';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { VerticalBarChart, PriceTrendLineChart } from '../components/AnalyticsCharts';

const DEMAND_BADGE = {
  High: 'success',
  Medium: 'warning',
  Low: 'danger'
};

const DEMAND_DOT = {
  High: 'bg-emerald-400',
  Medium: 'bg-amber-400',
  Low: 'bg-red-400'
};

const MarketPrices = () => {
  const [prices, setPrices] = useState([]);
  const [filterOpts, setFilterOpts] = useState({
    crops: [],
    categories: [],
    states: [],
    districts: [],
    markets: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [district, setDistrict] = useState('');
  const [market, setMarket] = useState('');
  const [demandLevel, setDemandLevel] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Comparison & Trend State
  const [selectedCrop, setSelectedCrop] = useState('Tomato');
  const [comparison, setComparison] = useState(null);
  const [trendMode, setTrendMode] = useState('daily'); // 'daily' | 'historical'

  // Selling Price Recommendation State
  const [preferredPrice, setPreferredPrice] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  // Market Price Notifications State
  const [alerts, setAlerts] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [alertCrop, setAlertCrop] = useState('Tomato');
  const [alertPrefs, setAlertPrefs] = useState({
    notifyOnPriceRise: true,
    notifyOnPriceDrop: true,
    notifyOnHighDemand: true,
    notifyOnBetterMarket: true
  });

  const fetchMarketPrices = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        limit: 8,
        search: search || undefined,
        category: category || undefined,
        state: stateFilter || undefined,
        district: district || undefined,
        market: market || undefined,
        demandLevel: demandLevel || undefined
      };
      const res = await getMarketPrices(params);
      setPrices(res.data?.items || []);
      setTotalPages(res.data?.pages || 1);
      if (res.data?.filters) {
        setFilterOpts(res.data.filters);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load market prices.');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, stateFilter, district, market, demandLevel]);

  const fetchComparison = useCallback(async (crop) => {
    if (!crop) return;
    try {
      const res = await compareCropMarkets(crop);
      setComparison(res.data);
    } catch {
      // ignore comparison fetch errors
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await getMyPriceAlerts();
      setAlerts(res.data?.alerts || []);
      setOpportunities(res.data?.opportunities || []);
    } catch {
      // non-farmer roles may not access alerts
    }
  }, []);

  useEffect(() => {
    fetchMarketPrices();
  }, [fetchMarketPrices]);

  useEffect(() => {
    fetchComparison(selectedCrop);
  }, [selectedCrop, fetchComparison]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleEvaluatePrice = async (e) => {
    e.preventDefault();
    if (!selectedCrop || !preferredPrice) return;
    setEvaluating(true);
    try {
      const res = await evaluateSellingPrice({
        cropName: selectedCrop,
        preferredPrice: Number(preferredPrice)
      });
      setEvaluation(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to evaluate selling price.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleSaveAlert = async (e) => {
    e.preventDefault();
    try {
      await upsertPriceAlert({
        cropName: alertCrop,
        ...alertPrefs
      });
      setSuccessMsg(`Market notification preference saved for ${alertCrop}.`);
      fetchAlerts();
      window.dispatchEvent(new Event('agritech-notifications-updated'));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save alert.');
    }
  };

  const handleDeleteAlert = async (id) => {
    try {
      await deletePriceAlert(id);
      fetchAlerts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove alert.');
    }
  };

  const toOptions = (arr) => arr.map((v) => ({ value: v, label: v }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              Market Price &amp; Crop Demand Analysis
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Compare mandi rates across markets, track estimated demand, and evaluate your selling prices.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
            <Info size={15} />
            <span>Demand indicators &amp; feed are Reference / Demo Data (not live APMC feed)</span>
          </div>
        </div>

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-lg flex justify-between items-center">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Filters */}
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="lg:col-span-2">
              <SearchBar
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search crop, district, or market..."
              />
            </div>
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              options={toOptions(filterOpts.categories)}
              placeholder="All Categories"
            />
            <Select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrict('');
                setMarket('');
                setPage(1);
              }}
              options={toOptions(filterOpts.states)}
              placeholder="All States"
            />
            <Select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setMarket('');
                setPage(1);
              }}
              options={toOptions(filterOpts.districts)}
              placeholder="All Districts"
            />
            <Select
              value={demandLevel}
              onChange={(e) => {
                setDemandLevel(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'High', label: 'High Demand' },
                { value: 'Medium', label: 'Medium Demand' },
                { value: 'Low', label: 'Low Demand' }
              ]}
              placeholder="All Demand"
            />
          </div>
        </Card>

        {/* Crop-wise Market Price Table */}
        {loading ? (
          <div className="py-12">
            <Loader size="lg" />
          </div>
        ) : prices.length === 0 ? (
          <EmptyState
            title="No market prices match your filters"
            description="Try clearing your search or location filters."
          />
        ) : (
          <Card title="Crop-wise Market Prices" subtitle="Price per kg & per quintal (100 kg) with estimated demand">
            <Table
              headers={[
                'Crop & Category',
                'Location (Market)',
                'Min / Max / Avg (per kg)',
                'Avg / Quintal',
                'Demand (Estimated)',
                'Trend & Updated'
              ]}
              data={prices}
              renderRow={(row) => (
                <tr
                  key={row._id}
                  onClick={() => {
                    setSelectedCrop(row.cropName);
                    setEvaluation(null);
                  }}
                  className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-slate-100">{row.cropName}</p>
                    <Badge variant="primary" className="mt-1">{row.category}</Badge>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-300">
                    <p className="font-semibold text-slate-100">{row.market}</p>
                    <p className="text-slate-400">
                      {row.district}, {row.state}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-200 space-y-0.5">
                    <p>Min: <strong>₹{row.minPricePerKg}/kg</strong> • Max: <strong>₹{row.maxPricePerKg}/kg</strong></p>
                    <p className="text-emerald-400 font-bold text-sm">Avg: ₹{row.avgPricePerKg}/kg</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-indigo-300">
                    ₹{row.avgPricePerQuintal}/qtl
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <Badge variant={DEMAND_BADGE[row.demandLevel] || 'info'}>
                        <span className={`h-2 w-2 rounded-full mr-1.5 ${DEMAND_DOT[row.demandLevel] || 'bg-sky-400'}`} />
                        {row.demandLevel} Demand
                      </Badge>
                      <p className="text-[10px] text-slate-500">Estimated / Demo</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs">
                    <div className="inline-flex items-center gap-1 font-semibold">
                      {row.trend === 'Rising' && (
                        <span className="text-emerald-400 inline-flex items-center gap-1">
                          <TrendingUp size={14} /> +{row.priceChangePercent}%
                        </span>
                      )}
                      {row.trend === 'Falling' && (
                        <span className="text-red-400 inline-flex items-center gap-1">
                          <TrendingDown size={14} /> {row.priceChangePercent}%
                        </span>
                      )}
                      {row.trend === 'Stable' && (
                        <span className="text-slate-300 inline-flex items-center gap-1">
                          <Minus size={14} /> {row.priceChangePercent}%
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Updated: {new Date(row.lastUpdated).toLocaleDateString()}
                    </p>
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}

        {/* Market Price Comparison & Trend Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card
            title={`Market Price Comparison — ${selectedCrop}`}
            subtitle="Compare minimum, maximum, and average rates across markets"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="w-56">
                <Select
                  label="Select Crop to Compare"
                  value={selectedCrop}
                  onChange={(e) => {
                    setSelectedCrop(e.target.value);
                    setEvaluation(null);
                  }}
                  options={toOptions(filterOpts.crops)}
                />
              </div>
              {comparison?.summary && (
                <div className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 px-3 py-2 rounded-lg inline-flex items-center gap-2">
                  <Award size={15} />
                  <span>
                    Top Market: <strong>{comparison.summary.bestMarketName}</strong> (₹{comparison.summary.bestMarketAvgPerKg}/kg)
                  </span>
                </div>
              )}
            </div>

            {comparison?.markets?.length ? (
              <div className="space-y-5">
                <VerticalBarChart
                  data={comparison.markets.map((m) => ({ label: m.market, value: m.avgPricePerKg }))}
                  labelKey="label"
                  valueKey="value"
                  valuePrefix="₹"
                  valueSuffix="/kg"
                  barColor="from-indigo-500 to-emerald-400"
                />
                <Table
                  headers={['Market', 'Min Price', 'Max Price', 'Avg Price']}
                  data={comparison.markets}
                  renderRow={(m) => (
                    <tr key={m._id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2.5 text-sm font-semibold text-slate-100">
                        {m.market} <span className="text-xs text-slate-400">({m.state})</span>
                      </td>
                      <td className="px-4 py-2.5 text-sm text-slate-300 text-right">₹{m.minPricePerKg}/kg</td>
                      <td className="px-4 py-2.5 text-sm text-slate-300 text-right">₹{m.maxPricePerKg}/kg</td>
                      <td className="px-4 py-2.5 text-sm font-bold text-emerald-400 text-right">₹{m.avgPricePerKg}/kg</td>
                    </tr>
                  )}
                />
              </div>
            ) : (
              <p className="text-sm text-slate-400">Select a crop to compare across markets.</p>
            )}
          </Card>

          <Card
            title={`Price Trend Analysis — ${selectedCrop}`}
            subtitle={comparison?.dataSource || 'Daily & historical average price movement'}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setTrendMode('daily')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    trendMode === 'daily' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Daily (7 Days)
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('historical')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    trendMode === 'historical' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Historical (6 Months)
                </button>
              </div>
              {comparison?.lastUpdated && (
                <span className="text-xs text-slate-400">
                  Last updated: {new Date(comparison.lastUpdated).toLocaleDateString()}
                </span>
              )}
            </div>

            <PriceTrendLineChart
              points={trendMode === 'daily' ? comparison?.dailyTrends || [] : comparison?.historicalTrends || []}
            />
          </Card>
        </div>

        {/* Farmer Selling Price Recommendation & Crop Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card
            title="Farmer Selling Price Recommendation"
            subtitle="Compare your planned selling price against market rates (does not modify your product prices)"
          >
            {comparison?.summary && (
              <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                  <p className="text-[11px] uppercase text-slate-400">Min Price</p>
                  <p className="text-lg font-bold text-slate-100">₹{comparison.summary.minPricePerKg}/kg</p>
                </div>
                <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                  <p className="text-[11px] uppercase text-indigo-300">Market Avg</p>
                  <p className="text-lg font-bold text-indigo-300">₹{comparison.summary.avgPricePerKg}/kg</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                  <p className="text-[11px] uppercase text-slate-400">Max Price</p>
                  <p className="text-lg font-bold text-emerald-400">₹{comparison.summary.maxPricePerKg}/kg</p>
                </div>
              </div>
            )}

            <form onSubmit={handleEvaluatePrice} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <Select
                  label="Crop"
                  value={selectedCrop}
                  onChange={(e) => {
                    setSelectedCrop(e.target.value);
                    setEvaluation(null);
                  }}
                  options={toOptions(filterOpts.crops)}
                />
                <Input
                  label="Your Preferred Selling Price (₹/kg)"
                  type="number"
                  min={1}
                  step="0.5"
                  value={preferredPrice}
                  onChange={(e) => setPreferredPrice(e.target.value)}
                  placeholder="e.g. 32"
                  required
                />
              </div>
              <Button type="submit" disabled={evaluating} className="inline-flex items-center gap-2">
                <Calculator size={15} />
                <span>{evaluating ? 'Analyzing...' : 'Evaluate Selling Price'}</span>
              </Button>
            </form>

            {evaluation && (
              <div className="mt-4 p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant={
                      evaluation.position === 'Below Market Average'
                        ? 'warning'
                        : evaluation.position === 'Above Market Average'
                          ? 'info'
                          : 'success'
                    }
                  >
                    {evaluation.position} ({evaluation.diffPercent > 0 ? `+${evaluation.diffPercent}%` : `${evaluation.diffPercent}%`})
                  </Badge>
                  <span className="text-xs text-slate-400">
                    Demand: <strong>{evaluation.demandLevel}</strong> (Estimated) • Trend: <strong>{evaluation.trend}</strong>
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{evaluation.recommendation}</p>
                <p className="text-xs text-slate-400">Best observed market: {evaluation.bestMarket}</p>
              </div>
            )}
          </Card>

          <Card
            title="Market Price & Demand Notifications"
            subtitle="Choose crops to monitor for price shifts and higher-paying markets"
          >
            <form onSubmit={handleSaveAlert} className="space-y-4">
              <Select
                label="Preferred Crop to Monitor"
                value={alertCrop}
                onChange={(e) => setAlertCrop(e.target.value)}
                options={toOptions(filterOpts.crops)}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertPrefs.notifyOnPriceRise}
                    onChange={(e) => setAlertPrefs({ ...alertPrefs, notifyOnPriceRise: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span>Price increases significantly</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertPrefs.notifyOnPriceDrop}
                    onChange={(e) => setAlertPrefs({ ...alertPrefs, notifyOnPriceDrop: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span>Price decreases significantly</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertPrefs.notifyOnHighDemand}
                    onChange={(e) => setAlertPrefs({ ...alertPrefs, notifyOnHighDemand: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span>Crop demand rises</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertPrefs.notifyOnBetterMarket}
                    onChange={(e) => setAlertPrefs({ ...alertPrefs, notifyOnBetterMarket: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-indigo-600"
                  />
                  <span>Better selling market found</span>
                </label>
              </div>
              <Button type="submit" size="sm" className="inline-flex items-center gap-1.5">
                <BellPlus size={14} />
                <span>Save Crop Alert</span>
              </Button>
            </form>

            {alerts.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Subscribed Crops ({alerts.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {alerts.map((a) => (
                    <span
                      key={a._id}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300"
                    >
                      {a.cropName}
                      <button
                        type="button"
                        onClick={() => handleDeleteAlert(a._id)}
                        className="text-slate-400 hover:text-red-400"
                        title="Remove alert"
                      >
                        <Trash2 size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {opportunities.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Active Market Alerts
                </p>
                {opportunities.slice(0, 4).map((op, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-200 flex items-center justify-between gap-2">
                    <span>{op.message}</span>
                    <Badge variant={op.severity || 'info'}>{op.type}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MarketPrices;
