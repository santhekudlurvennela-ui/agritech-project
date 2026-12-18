import React from 'react';

// Responsive vertical bar chart (used for Monthly Revenue, Product Sales, Market Comparisons)
export const VerticalBarChart = ({
  data = [],
  labelKey = 'label',
  valueKey = 'value',
  valuePrefix = '',
  valueSuffix = '',
  barColor = 'from-indigo-500 to-violet-500',
  emptyText = 'No chart data available'
}) => {
  if (!data.length) {
    return <p className="text-sm text-slate-500 py-8 text-center">{emptyText}</p>;
  }

  const maxVal = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);

  return (
    <div className="space-y-3">
      <div className="h-48 flex items-end gap-3 pt-4 pb-1 px-2 border-b border-slate-800">
        {data.map((item, idx) => {
          const val = Number(item[valueKey]) || 0;
          const heightPct = Math.max(val > 0 ? 8 : 2, Math.round((val / maxVal) * 100));
          return (
            <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group min-w-[36px]">
              <span className="text-[11px] font-semibold text-slate-300 mb-1 opacity-80 group-hover:opacity-100 truncate max-w-full">
                {valuePrefix}
                {val}
                {valueSuffix}
              </span>
              <div
                className={`w-full max-w-[44px] rounded-t-md bg-gradient-to-t ${barColor} transition-all duration-300 group-hover:brightness-110`}
                style={{ height: `${heightPct}%` }}
                title={`${item[labelKey]}: ${valuePrefix}${val}${valueSuffix}`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-3 px-2">
        {data.map((item, idx) => (
          <div key={idx} className="flex-1 text-center text-[11px] text-slate-400 truncate min-w-[36px]" title={item[labelKey]}>
            {item[labelKey]}
          </div>
        ))}
      </div>
    </div>
  );
};

// Horizontal stacked progress comparison (Sold vs Remaining Stock per product)
export const StockComparisonBars = ({ products = [] }) => {
  if (!products.length) {
    return <p className="text-sm text-slate-500 py-8 text-center">No product stock records yet.</p>;
  }

  return (
    <div className="space-y-4">
      {products.map((item) => {
        const total = Math.max(item.totalStock || 0, (item.soldQuantity || 0) + (item.remainingStock || 0), 1);
        const soldPct = Math.round(((item.soldQuantity || 0) / total) * 100);
        const remPct = Math.max(0, 100 - soldPct);

        return (
          <div key={item._id || item.name} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200">{item.name}</span>
              <span className="text-slate-400">
                Sold: <strong className="text-emerald-400">{item.soldQuantity}</strong> / Total:{' '}
                <strong className="text-slate-200">{total}</strong> {item.unit || 'kg'} ({soldPct}% sold)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex border border-slate-700/60">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                style={{ width: `${soldPct}%` }}
                title={`Sold: ${item.soldQuantity}`}
              />
              <div
                className="h-full bg-indigo-500/40 transition-all duration-300"
                style={{ width: `${remPct}%` }}
                title={`Remaining: ${item.remainingStock}`}
              />
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-5 pt-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 inline-block" /> Sold Quantity
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500/50 inline-block" /> Remaining Stock
        </span>
      </div>
    </div>
  );
};

// Horizontal distribution bars (Order Status Distribution)
export const StatusDistributionList = ({ items = [] }) => {
  if (!items.length) {
    return <p className="text-sm text-slate-500 py-8 text-center">No order records yet.</p>;
  }

  const total = Math.max(
    items.reduce((sum, i) => sum + (i.count || 0), 0),
    1
  );

  const colorMap = {
    'Order Placed': 'bg-amber-500',
    'Order Accepted': 'bg-sky-500',
    Processing: 'bg-indigo-500',
    Packed: 'bg-violet-500',
    Shipped: 'bg-blue-500',
    'Out for Delivery': 'bg-teal-500',
    Delivered: 'bg-emerald-500',
    Rejected: 'bg-red-500',
    Cancelled: 'bg-slate-500'
  };

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.round(((item.count || 0) / total) * 100);
        const barBg = colorMap[item.status] || 'bg-indigo-500';
        return (
          <div key={item.status} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-200 font-medium">{item.status}</span>
              <span className="text-slate-400">
                {item.count} ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full ${barBg}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Clean SVG Line Trend Chart for Daily / Historical Market Prices
export const PriceTrendLineChart = ({ points = [] }) => {
  if (!points.length) {
    return <p className="text-sm text-slate-500 py-8 text-center">No price trend data available.</p>;
  }

  const width = 560;
  const height = 180;
  const padX = 28;
  const padY = 22;

  const prices = points.map((p) => Number(p.avgPricePerKg) || 0);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const range = Math.max(maxP - minP, 1);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (((Number(p.avgPricePerKg) || 0) - minP) / range) * (height - padY * 2);
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#334155" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="#818cf8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
            <text x={c.x} y={c.y - 10} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
              ₹{c.avgPricePerKg}
            </text>
            <text x={c.x} y={height - 4} textAnchor="middle" fill="#94a3b8" fontSize="10">
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};
