"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { formatIDR } from "@/lib/format";

/* ===================== CUSTOM TOOLTIP ===================== */
interface TooltipPayloadItem {
  name?: string;
  value?: number;
  dataKey?: string;
  color?: string;
}

function CashflowTooltip({
  active,
  payload,
  label,
  labelPrefix = "",
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  labelPrefix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const income = payload.find((p) => p.dataKey === "income")?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === "expense")?.value ?? 0;
  const hasBoth =
    payload.some((p) => p.dataKey === "income") &&
    payload.some((p) => p.dataKey === "expense");
  const net = income - expense;

  return (
    <div className="rounded-xl bg-[#0B1F4B]/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-xl border border-white/10 min-w-[180px]">
      <p className="text-[11px] font-semibold text-blue-200 mb-2">
        {labelPrefix}
        {label}
      </p>
      <div className="space-y-1.5 text-xs">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-blue-100">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    entry.dataKey === "income"
                      ? "#34D399"
                      : entry.dataKey === "expense"
                      ? "#60A5FA"
                      : "#38BDF8",
                }}
              />
              {entry.name}
            </span>
            <span className="font-semibold font-mono-num text-white">
              {formatIDR(entry.value ?? 0)}
            </span>
          </div>
        ))}
        {hasBoth && (
          <div className="pt-1.5 mt-1.5 border-t border-white/15 flex items-center justify-between gap-4">
            <span className="text-[11px] text-blue-200">Selisih Bersih</span>
            <span
              className={`font-semibold font-mono-num ${
                net >= 0 ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {net >= 0 ? "+" : ""}
              {formatIDR(net)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ===================== 1. CASHFLOW CHART ===================== */
export function CashflowChart({
  data,
  showNetLine = false,
  height = 250,
  allowModeSwitch = true,
}: {
  data: Array<{
    monthKey: string;
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  showNetLine?: boolean;
  height?: number;
  allowModeSwitch?: boolean;
}) {
  const [mode, setMode] = useState<"bar" | "area">("bar");

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-400">
        Belum ada data arus kas untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Legend + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />
            Pemasukan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#60A5FA]" />
            Pengeluaran
          </span>
          {showNetLine && mode === "bar" && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-[#0B1F4B]" />
              Arus Kas Bersih
            </span>
          )}
        </div>

        {allowModeSwitch && (
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setMode("bar")}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                mode === "bar"
                  ? "bg-white text-[#0B1F4B] shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Batang
            </button>
            <button
              type="button"
              onClick={() => setMode("area")}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                mode === "area"
                  ? "bg-white text-[#0B1F4B] shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Tren
            </button>
          </div>
        )}
      </div>

      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          {mode === "bar" ? (
            <ComposedChart
              data={data}
              margin={{ top: 10, right: 8, left: 0, bottom: 2 }}
              barGap={5}
            >
              <defs>
                <linearGradient id="kotIncomeBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity={1} />
                  <stop offset="100%" stopColor="#0B1F4B" stopOpacity={0.92} />
                </linearGradient>
                <linearGradient id="kotExpenseBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#93C5FD" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                width={52}
                tickFormatter={(v) => formatIDR(v, true).replace("Rp ", "")}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<CashflowTooltip />}
                cursor={{ fill: "#eff6ff", opacity: 0.7 }}
              />
              <Bar
                dataKey="income"
                name="Pemasukan"
                fill="url(#kotIncomeBar)"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                name="Pengeluaran"
                fill="url(#kotExpenseBar)"
                radius={[6, 6, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
              {showNetLine && (
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Arus Kas Bersih"
                  stroke="#0B1F4B"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#FFFFFF", stroke: "#0B1F4B", strokeWidth: 2 }}
                  activeDot={{ r: 5.5, fill: "#1D4ED8", stroke: "#FFFFFF", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 10, right: 8, left: 0, bottom: 2 }}
            >
              <defs>
                <linearGradient id="kotIncArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="kotExpArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#64748b", fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                width={52}
                tickFormatter={(v) => formatIDR(v, true).replace("Rp ", "")}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CashflowTooltip />} />
              <Area
                type="monotone"
                dataKey="income"
                name="Pemasukan"
                stroke="#1D4ED8"
                strokeWidth={2.5}
                fill="url(#kotIncArea)"
                activeDot={{ r: 5, fill: "#1D4ED8", stroke: "#FFFFFF", strokeWidth: 2 }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="expense"
                name="Pengeluaran"
                stroke="#38BDF8"
                strokeWidth={2.5}
                fill="url(#kotExpArea)"
                activeDot={{ r: 5, fill: "#0284C7", stroke: "#FFFFFF", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ===================== 2. INTERACTIVE DONUT CHART ===================== */
export interface CategorySlice {
  id: string;
  name: string;
  color: string;
  amount: number;
  count: number;
  percentage: number;
}

export function InteractiveDonutChart({
  data,
  totalLabel,
  emptyText,
}: {
  data: CategorySlice[];
  totalLabel: string;
  emptyText: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">{emptyText}</div>
    );
  }

  const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);
  const activeItem = activeIndex !== null ? data[activeIndex] : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
      {/* Donut with Dynamic Center KPI */}
      <div className="sm:col-span-5 relative h-56 flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={3}
              cornerRadius={5}
              stroke="none"
              isAnimationActive={false}
              onMouseEnter={(_, idx) => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={(_, idx) =>
                setActiveIndex((prev) => (prev === idx ? null : idx))
              }
            >
              {data.map((entry, idx) => {
                const isDimmed = activeIndex !== null && activeIndex !== idx;
                return (
                  <Cell
                    key={entry.id}
                    fill={entry.color}
                    fillOpacity={isDimmed ? 0.28 : 1}
                    style={{
                      cursor: "pointer",
                      transition: "fill-opacity 200ms ease",
                    }}
                  />
                );
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate max-w-[115px]">
            {activeItem ? activeItem.name : totalLabel}
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#0B1F4B] font-mono-num mt-0.5">
            {formatIDR(activeItem ? activeItem.amount : totalAmount, true)}
          </p>
          <p className="text-[11px] font-semibold text-[#1D4ED8] font-mono-num">
            {activeItem ? `${activeItem.percentage}%` : `${data.length} kategori`}
          </p>
        </div>
      </div>

      {/* Interactive Ranked List */}
      <div className="sm:col-span-7 space-y-2 max-h-56 overflow-y-auto pr-1">
        {data.map((item, idx) => {
          const isActive = activeIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
              className={`w-full text-left rounded-xl px-3 py-2 border transition cursor-pointer ${
                isActive
                  ? "bg-blue-50/70 border-blue-200"
                  : "bg-white border-transparent hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 flex items-center gap-2 truncate">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-semibold text-[#0B1F4B] font-mono-num shrink-0">
                  {formatIDR(item.amount)}
                </span>
              </div>
              <div className="flex items-center gap-2.5 mt-1.5">
                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(item.percentage, 100)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-500 font-mono-num w-10 text-right">
                  {item.percentage}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ===================== 3. DAILY ACTIVITY AREA CHART ===================== */
export function DailyActivityChart({
  data,
}: {
  data: Array<{ day: string; income: number; expense: number }>;
}) {
  const [seriesMode, setSeriesMode] = useState<"expense" | "income" | "stacked">(
    "expense"
  );

  // Format clean ticks like "Tgl 01", "Tgl 07", ...
  const chartData = data.map((d) => ({
    ...d,
    label: `Tgl ${d.day}`,
  }));

  const maxVal = Math.max(
    1,
    ...chartData.map((d) =>
      seriesMode === "expense"
        ? d.expense
        : seriesMode === "income"
        ? d.income
        : d.income + d.expense
    )
  );

  return (
    <div className="space-y-4">
      {/* Minimal Header Strip: Legend + Clean 3-Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
          {(seriesMode === "expense" || seriesMode === "stacked") && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0052FF]" />
              Pengeluaran
            </span>
          )}
          {(seriesMode === "income" || seriesMode === "stacked") && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00A389]" />
              Pemasukan
            </span>
          )}
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
          {(
            [
              ["expense", "Pengeluaran"],
              ["income", "Pemasukan"],
              ["stacked", "Gabungan"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSeriesMode(key)}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                seriesMode === key
                  ? "bg-white text-[#0B1F4B] shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Crisp High-Contrast Telemetry Spline Chart */}
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, left: 2, bottom: 4 }}
          >
            <defs>
              <linearGradient id="kotTelemetryBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0052FF" stopOpacity={0.28} />
                <stop offset="75%" stopColor="#0052FF" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#0052FF" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="kotTelemetryTeal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00A389" stopOpacity={0.28} />
                <stop offset="75%" stopColor="#00A389" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#00A389" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="4 4"
              stroke="#dbe3ee"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              interval={5}
              tick={{ fill: "#475569", fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              dy={8}
            />

            <YAxis
              width={56}
              tickCount={3}
              domain={[0, Math.ceil(maxVal * 1.15)]}
              tickFormatter={(v) =>
                v === 0 ? "Rp 0" : formatIDR(v, true)
              }
              tick={{ fill: "#475569", fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              content={<CashflowTooltip />}
              cursor={{
                stroke: "#64748b",
                strokeWidth: 1.25,
                strokeDasharray: "3 3",
              }}
            />

            {seriesMode === "expense" && (
              <Area
                type="monotone"
                dataKey="expense"
                name="Pengeluaran"
                stroke="#0052FF"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="url(#kotTelemetryBlue)"
                dot={false}
                activeDot={{
                  r: 5,
                  fill: "#0052FF",
                  stroke: "#FFFFFF",
                  strokeWidth: 2.5,
                }}
                isAnimationActive={true}
                animationDuration={220}
              />
            )}

            {seriesMode === "income" && (
              <Area
                type="monotone"
                dataKey="income"
                name="Pemasukan"
                stroke="#00A389"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="url(#kotTelemetryTeal)"
                dot={false}
                activeDot={{
                  r: 5,
                  fill: "#00A389",
                  stroke: "#FFFFFF",
                  strokeWidth: 2.5,
                }}
                isAnimationActive={true}
                animationDuration={220}
              />
            )}

            {seriesMode === "stacked" && (
              <>
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Pengeluaran"
                  stackId="1"
                  stroke="#0052FF"
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="url(#kotTelemetryBlue)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: "#0052FF",
                    stroke: "#FFFFFF",
                    strokeWidth: 2.5,
                  }}
                  isAnimationActive={true}
                  animationDuration={450}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Pemasukan"
                  stackId="1"
                  stroke="#00A389"
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="url(#kotTelemetryTeal)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: "#00A389",
                    stroke: "#FFFFFF",
                    strokeWidth: 2.5,
                  }}
                  isAnimationActive={true}
                  animationDuration={450}
                />
              </>
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
