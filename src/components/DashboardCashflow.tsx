"use client";

import { useState } from "react";
import { formatIDR } from "@/lib/format";
import type { AnalyticsResponse } from "@/types/finance";

const series = [
  { key: "income", label: "Pemasukan", color: "#1D4ED8" },
  { key: "expense", label: "Pengeluaran", color: "#60A5FA" },
] as const;

export function DashboardCashflow({ data }: { data: AnalyticsResponse["monthlySeries"] }) {
  const [trend, setTrend] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected === null ? null : data[selected];
  const peak = Math.max(4, ...data.flatMap((row) => [row.income, row.expense]));
  const unit = 10 ** Math.floor(Math.log10(peak / 4));
  const step = Math.ceil(peak / (4 * unit)) * unit;
  const percent = (amount: number) => (amount / (step * 4)) * 100;

  if (!data.length) return <p className="text-xs text-slate-500">Belum ada data arus kas.</p>;

  return (
    <div className="text-[11px] font-medium text-slate-600">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-4">
          {series.map(({ key, label, color }) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
              {label}
            </span>
          ))}
        </div>
        <div className="flex rounded-lg bg-slate-100 p-0.5 font-semibold">
          {["Batang", "Tren"].map((label, i) => (
            <button key={label} type="button" aria-pressed={trend === Boolean(i)}
              onClick={() => setTrend(Boolean(i))}
              className="cursor-pointer rounded-md px-2.5 py-1 aria-pressed:bg-white aria-pressed:text-[#0B1F4B] aria-pressed:shadow-2xs">
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative ml-12 mt-6 mb-7 flex h-[208px]" onPointerLeave={() => setSelected(null)}>
        {[0, 1, 2, 3, 4].map((tick) => (
          <div key={tick} className="absolute w-full border-t border-dashed border-slate-200"
            style={{ bottom: tick * 25 + "%" }}>
            <span className="absolute right-full mr-2 -translate-y-1/2 whitespace-nowrap text-slate-400">
              {formatIDR(tick * step, true).replace(/^Rp\s*/, "")}
            </span>
          </div>
        ))}
        {trend && (
          <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {series.map(({ key, color }) => {
              const points = data.map((row, i) =>
                ((i + 0.5) * 100 / data.length) + "," + (100 - percent(row[key]))
              ).join(" ");
              const edge = 50 / data.length;
              return (
                <g key={key}>
                  <polygon points={edge + ",100 " + points + " " + (100 - edge) + ",100"} fill={color} opacity=".12" />
                  <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </g>
              );
            })}
          </svg>
        )}
        {data.map((row, i) => (
          <button key={row.monthKey} type="button"
            aria-label={row.label + ", pemasukan " + formatIDR(row.income) + ", pengeluaran " + formatIDR(row.expense) + ", selisih " + formatIDR(row.net)}
            className="relative flex min-w-0 flex-1 items-end justify-center gap-1 hover:bg-blue-50/50"
            onPointerEnter={() => setSelected(i)} onClick={() => setSelected(i)}
            onFocus={() => setSelected(i)} onBlur={() => setSelected(null)}
            onKeyDown={(e) => { if (e.key === "Escape") setSelected(null); }}>
            {series.map(({ key, color }) => trend ? (
              <span key={key} className="absolute size-2 translate-y-1/2 rounded-full border border-white"
                style={{ bottom: percent(row[key]) + "%", backgroundColor: color }} />
            ) : (
              <span key={key} className="w-1/3 max-w-6 rounded-t-md"
                style={{ height: percent(row[key]) + "%", backgroundColor: color }} />
            ))}
            <span className="absolute top-full mt-2 whitespace-nowrap text-[10px] sm:text-[11px]">{row.label}</span>
          </button>
        ))}
        {active && (
          <div className={`pointer-events-none absolute top-2 rounded-xl bg-[#0B1F4B]/95 p-3 text-white shadow-xl ${(selected ?? 0) < data.length / 2 ? "right-0" : "left-0"}`}>
            <p className="mb-1 text-blue-200">{active.label}</p>
            {series.map(({ key, label }) => (
              <p key={key} className="flex justify-between gap-3">{label}<b>{formatIDR(active[key])}</b></p>
            ))}
            <p className="mt-1 flex justify-between gap-3 border-t border-white/20 pt-1">Selisih Bersih<b>{formatIDR(active.net)}</b></p>
          </div>
        )}
      </div>
    </div>
  );
}
