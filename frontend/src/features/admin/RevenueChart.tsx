import { useState } from 'react';
import type { AdminStatsRange } from '../../types/api';
import { formatCurrency } from '../../utils/format';

interface RevenuePoint {
  date: string;
  label: string;
  revenue: number;
  bookings: number;
}

interface RevenueChartProps {
  series: RevenuePoint[];
  range: AdminStatsRange;
  onRangeChange: (next: AdminStatsRange) => void;
  periodRevenue: number;
  previousRevenue: number;
  isLoading?: boolean;
  isError?: boolean;
}

const RANGE_OPTIONS: Array<{ value: AdminStatsRange; label: string }> = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
];

export function RevenueChart({
  series,
  range,
  onRangeChange,
  periodRevenue,
  previousRevenue,
  isLoading = false,
  isError = false,
}: RevenueChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 220;
  const padLeft = 56;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...series.map((p) => p.revenue), 1);
  const points = series.map((pt, idx) => {
    const x =
      series.length <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (series.length - 1)) * plotW;
    const y = padTop + plotH - (pt.revenue / maxVal) * plotH;
    return { ...pt, x, y };
  });

  const linePath =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1]!.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0]!.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const growthPct =
    previousRevenue > 0
      ? Math.round(((periodRevenue - previousRevenue) / previousRevenue) * 1000) / 10
      : null;

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points.length > 0
        ? points[points.length - 1]!
        : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-primary-900 dark:text-white">
            Revenue Analytics
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Period total:{' '}
            <span className="font-semibold text-primary-900 dark:text-white">
              {formatCurrency(periodRevenue)}
            </span>
            {growthPct !== null && (
              <span
                className={`ml-2 font-semibold ${growthPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
              >
                {growthPct >= 0 ? `↑ +${growthPct}%` : `↓ ${growthPct}%`} vs prior period
              </span>
            )}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          {RANGE_OPTIONS.map((opt) => {
            const selected = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onRangeChange(opt.value)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-5 h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      ) : isError ? (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          Unable to load revenue analytics right now.
        </div>
      ) : points.length === 0 ? (
        <div className="mt-5 flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          No revenue records found in the selected range.
        </div>
      ) : (
        <div className="relative mt-4">
          {activePoint && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-800/70">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {activePoint.label} ({activePoint.bookings}{' '}
                {activePoint.bookings === 1 ? 'booking' : 'bookings'})
              </span>
              <span className="font-bold text-indigo-700 dark:text-indigo-300">
                {formatCurrency(activePoint.revenue)}
              </span>
            </div>
          )}

          <svg
            data-testid="revenue-chart-svg"
            viewBox={`0 0 ${width} ${height}`}
            className="h-52 w-full overflow-visible"
            role="img"
            aria-label="Revenue Analytics line chart"
          >
            <defs>
              <linearGradient id="stagepass-rev-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((tick) => {
              const y = padTop + plotH - tick * plotH;
              const val = Math.round(maxVal * tick);
              const label =
                val >= 100000
                  ? `₹${(val / 100000).toFixed(1)}L`
                  : val >= 1000
                    ? `₹${Math.round(val / 1000)}k`
                    : `₹${val}`;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[11px]"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#stagepass-rev-fill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((pt, idx) => (
              <g key={pt.date}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredIdx === idx ? 5 : 3.5}
                  fill="#ffffff"
                  stroke="#4f46e5"
                  strokeWidth="2.5"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  tabIndex={0}
                  aria-label={`${pt.label}: ${formatCurrency(pt.revenue)}`}
                />
                {(points.length <= 8 || idx % Math.ceil(points.length / 6) === 0 || idx === points.length - 1) && (
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-400 text-[11px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      )}
    </section>
  );
}
