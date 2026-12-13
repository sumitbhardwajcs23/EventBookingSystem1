import type { CategoryUtilizationItem } from '../../types/api';
import { formatCurrency } from '../../utils/format';

const PALETTE = [
  '#2563eb',
  '#4f46e5',
  '#0891b2',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#db2777',
];

interface TrendPoint {
  date: string;
  label: string;
  bookings: number;
  ticketsSold: number;
  revenue: number;
}

export function CategoryCharts({
  categories,
  trends,
}: {
  categories: CategoryUtilizationItem[];
  trends: TrendPoint[];
}) {
  const activeCats = categories.slice(0, 8);
  const maxTickets = Math.max(...activeCats.map((c) => c.ticketsSold), 1);
  const maxRevenue = Math.max(...activeCats.map((c) => c.totalRevenue), 1);

  const barW = 520;
  const barH = 220;
  const padL = 110;
  const padR = 54;
  const padT = 18;
  const padB = 18;
  const plotW = barW - padL - padR;

  const revPlotH = 150;
  const revBaseY = 175;
  const colStep = activeCats.length > 0 ? (barW - 60) / activeCats.length : 60;

  const trendW = 540;
  const trendH = 210;
  const trendPadL = 44;
  const trendPadR = 18;
  const trendPadT = 20;
  const trendPadB = 34;
  const trendPlotW = trendW - trendPadL - trendPadR;
  const trendPlotH = trendH - trendPadT - trendPadB;
  const maxTrendTickets = Math.max(...trends.map((t) => t.ticketsSold), 1);

  const trendPoints = trends.map((t, idx) => {
    const x =
      trends.length <= 1
        ? trendPadL + trendPlotW / 2
        : trendPadL + (idx / (trends.length - 1)) * trendPlotW;
    const y = trendPadT + trendPlotH - (t.ticketsSold / maxTrendTickets) * trendPlotH;
    return { ...t, x, y };
  });

  const trendPath =
    trendPoints.length > 0
      ? trendPoints
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ')
      : '';

  const totalDistTickets = activeCats.reduce((s, c) => s + c.ticketsSold, 0);
  const totalDistBase =
    totalDistTickets > 0
      ? totalDistTickets
      : activeCats.reduce((s, c) => s + c.totalEvents, 0);

  let runningOffset = 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Category-wise Ticket Sales Bar Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-primary-900 dark:text-white">
          Category-Wise Ticket Sales
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Confirmed tickets sold across categories
        </p>
        <div className="mt-4 overflow-x-auto">
          <svg
            data-testid="category-sales-chart"
            viewBox={`0 0 ${barW} ${barH}`}
            role="img"
            aria-label="Category-wise ticket sales bar chart"
            className="h-56 w-full min-w-[340px]"
          >
            {activeCats.map((cat, idx) => {
              const rowH = (barH - padT - padB) / Math.max(activeCats.length, 1);
              const y = padT + idx * rowH + rowH * 0.2;
              const h = Math.max(10, rowH * 0.56);
              const w = (cat.ticketsSold / maxTickets) * plotW;
              return (
                <g key={cat.slug}>
                  <text
                    x={padL - 8}
                    y={y + h / 2 + 4}
                    textAnchor="end"
                    className="fill-slate-600 text-[10px] font-medium dark:fill-slate-300"
                  >
                    {cat.name.slice(0, 15)}
                  </text>
                  <rect
                    x={padL}
                    y={y}
                    width={Math.max(4, w)}
                    height={h}
                    rx={4}
                    fill={PALETTE[idx % PALETTE.length]}
                  />
                  <text
                    x={padL + Math.max(4, w) + 6}
                    y={y + h / 2 + 4}
                    className="fill-slate-700 text-[10px] font-bold dark:fill-slate-200"
                  >
                    {cat.ticketsSold}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 2. Category-wise Revenue Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-primary-900 dark:text-white">
          Category-Wise Revenue
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Net confirmed revenue per category (INR)
        </p>
        <div className="mt-4 overflow-x-auto">
          <svg
            data-testid="category-revenue-chart"
            viewBox={`0 0 ${barW} ${barH}`}
            role="img"
            aria-label="Category-wise revenue chart"
            className="h-56 w-full min-w-[340px]"
          >
            <line x1={40} x2={barW - 15} y1={revBaseY} y2={revBaseY} stroke="#cbd5e1" />
            {activeCats.map((cat, idx) => {
              const barWidth = Math.min(34, colStep * 0.56);
              const x = 44 + idx * colStep + (colStep - barWidth) / 2;
              const h = (cat.totalRevenue / maxRevenue) * revPlotH;
              const y = revBaseY - h;
              return (
                <g key={cat.slug}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(3, h)}
                    rx={4}
                    fill="#2563eb"
                  />
                  <text
                    x={x + barWidth / 2}
                    y={Math.max(14, y - 5)}
                    textAnchor="middle"
                    className="fill-slate-700 text-[9px] font-semibold dark:fill-slate-200"
                  >
                    {cat.totalRevenue >= 1000
                      ? `₹${(cat.totalRevenue / 1000).toFixed(1)}k`
                      : formatCurrency(cat.totalRevenue)}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={revBaseY + 14}
                    textAnchor="middle"
                    className="fill-slate-500 text-[9px] dark:fill-slate-400"
                  >
                    {cat.name.split(' ')[0]?.slice(0, 8)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 3. Category Utilization Percentage Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-primary-900 dark:text-white">
          Category Utilization %
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          (Tickets Sold / Total Ticket Capacity) × 100
        </p>
        <div className="mt-4 overflow-x-auto">
          <svg
            data-testid="category-utilization-chart"
            viewBox={`0 0 ${barW} ${barH}`}
            role="img"
            aria-label="Category utilization percentage chart"
            className="h-56 w-full min-w-[340px]"
          >
            {activeCats.map((cat, idx) => {
              const rowH = (barH - padT - padB) / Math.max(activeCats.length, 1);
              const y = padT + idx * rowH + rowH * 0.22;
              const h = Math.max(10, rowH * 0.54);
              const trackW = plotW;
              const fillW = (Math.min(100, cat.utilizationPercentage) / 100) * trackW;
              return (
                <g key={cat.slug}>
                  <text
                    x={padL - 8}
                    y={y + h / 2 + 4}
                    textAnchor="end"
                    className="fill-slate-600 text-[10px] font-medium dark:fill-slate-300"
                  >
                    {cat.name.slice(0, 15)}
                  </text>
                  <rect
                    x={padL}
                    y={y}
                    width={trackW}
                    height={h}
                    rx={4}
                    className="fill-slate-100 dark:fill-slate-800"
                  />
                  <rect
                    x={padL}
                    y={y}
                    width={Math.max(0, fillW)}
                    height={h}
                    rx={4}
                    fill={
                      cat.utilizationPercentage >= 75
                        ? '#059669'
                        : cat.utilizationPercentage >= 35
                          ? '#2563eb'
                          : '#d97706'
                    }
                  />
                  <text
                    x={padL + trackW + 8}
                    y={y + h / 2 + 4}
                    className="fill-slate-700 text-[10px] font-bold dark:fill-slate-200"
                  >
                    {cat.utilizationPercentage}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 4. Booking Trends Over Time */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-primary-900 dark:text-white">
          Booking Trends Over Time
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Daily ticket volume trend for filtered bookings
        </p>
        <div className="mt-4 overflow-x-auto">
          {trendPoints.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No confirmed bookings in the selected date window.
            </div>
          ) : (
            <svg
              data-testid="booking-trends-chart"
              viewBox={`0 0 ${trendW} ${trendH}`}
              role="img"
              aria-label="Booking trends over time chart"
              className="h-56 w-full min-w-[340px]"
            >
              <line
                x1={trendPadL}
                x2={trendW - trendPadR}
                y1={trendPadT + trendPlotH}
                y2={trendPadT + trendPlotH}
                stroke="#cbd5e1"
              />
              {trendPoints.length > 1 && (
                <path
                  d={trendPath}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {trendPoints.map((pt) => (
                <g key={pt.date}>
                  <circle cx={pt.x} cy={pt.y} r={4} fill="#2563eb" stroke="#ffffff" strokeWidth={1.5} />
                  <text
                    x={pt.x}
                    y={pt.y - 8}
                    textAnchor="middle"
                    className="fill-slate-700 text-[9px] font-bold dark:fill-slate-200"
                  >
                    {pt.ticketsSold}
                  </text>
                  <text
                    x={pt.x}
                    y={trendH - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[9px] dark:fill-slate-400"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
      </section>

      {/* 5. Category Distribution Donut Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-primary-900 dark:text-white">
          Category Distribution
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {totalDistTickets > 0
            ? 'Share of confirmed ticket sales by category'
            : 'Share of hosted events by category'}
        </p>
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
          <svg
            data-testid="category-distribution-chart"
            viewBox="0 0 180 180"
            role="img"
            aria-label="Category distribution donut chart"
            className="h-44 w-44 shrink-0"
          >
            <circle cx={90} cy={90} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={24} />
            {totalDistBase > 0 &&
              activeCats.map((cat, idx) => {
                const value = totalDistTickets > 0 ? cat.ticketsSold : cat.totalEvents;
                const segLen = (value / totalDistBase) * circumference;
                const offset = -runningOffset;
                runningOffset += segLen;
                if (segLen <= 0) return null;
                return (
                  <circle
                    key={cat.slug}
                    cx={90}
                    cy={90}
                    r={radius}
                    fill="none"
                    stroke={PALETTE[idx % PALETTE.length]}
                    strokeWidth={24}
                    strokeDasharray={`${segLen} ${circumference}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 90 90)"
                  />
                );
              })}
            <text
              x={90}
              y={86}
              textAnchor="middle"
              className="fill-primary-900 text-sm font-extrabold dark:fill-white"
            >
              {totalDistBase}
            </text>
            <text
              x={90}
              y={102}
              textAnchor="middle"
              className="fill-slate-500 text-[9px] uppercase dark:fill-slate-400"
            >
              {totalDistTickets > 0 ? 'Tickets' : 'Events'}
            </text>
          </svg>

          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {activeCats.map((cat, idx) => {
              const value = totalDistTickets > 0 ? cat.ticketsSold : cat.totalEvents;
              const share =
                totalDistBase > 0 ? Math.round((value / totalDistBase) * 1000) / 10 : 0;
              return (
                <div
                  key={cat.slug}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-primary-900 dark:text-white">
                      {cat.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {share}% ({value})
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
