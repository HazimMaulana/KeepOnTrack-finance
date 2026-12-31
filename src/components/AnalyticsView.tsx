"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import type { AccountItem, AnalyticsResponse } from "@/types/finance";
import { formatIDR } from "@/lib/format";
import {
  CashflowChart,
  InteractiveDonutChart,
  DailyActivityChart,
} from "./FinanceCharts";

interface AnalyticsViewProps {
  accounts: AccountItem[];
  selectedMonth: string;
  onMonthChange: (m: string) => void;
  initialAnalytics?: AnalyticsResponse | null;
  dataVersion?: number;
}

const analyticsCache = new Map<string, AnalyticsResponse>();

export function AnalyticsView({
  accounts,
  selectedMonth,
  onMonthChange,
  initialAnalytics = null,
  dataVersion = 0,
}: AnalyticsViewProps) {
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [monthsRange, setMonthsRange] = useState(6);

  const canReuseInitial =
    accountFilter === "ALL" &&
    monthsRange === 6 &&
    Boolean(initialAnalytics) &&
    initialAnalytics?.month === selectedMonth;

  const cacheKey = `${dataVersion}:${selectedMonth}:${accountFilter}:${monthsRange}`;
  const cachedOrInitial = canReuseInitial
    ? initialAnalytics
    : analyticsCache.get(cacheKey) ?? null;

  const [data, setData] = useState<AnalyticsResponse | null>(cachedOrInitial);
  const [loading, setLoading] = useState(!cachedOrInitial);

  useEffect(() => {
    if (canReuseInitial && initialAnalytics) {
      setData(initialAnalytics);
      setLoading(false);
      return;
    }

    const cached = analyticsCache.get(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          month: selectedMonth,
          months: String(monthsRange),
        });
        if (accountFilter === "PERSONAL" || accountFilter === "SHARED") {
          params.set("accountType", accountFilter);
        } else if (accountFilter !== "ALL") {
          params.set("accountId", accountFilter);
        }
        const res = await fetch(`/api/analytics?${params.toString()}`);
        if (res.ok && active) {
          const json: AnalyticsResponse = await res.json();
          analyticsCache.set(cacheKey, json);
          setData(json);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth, accountFilter, monthsRange, cacheKey, canReuseInitial, initialAnalytics]);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0B1F4B]">
            Analisis Keuangan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Grafik interaktif arus kas, komposisi kategori, dan aktivitas harian
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#1D4ED8]"
          />
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#1D4ED8]"
          >
            <option value="ALL">Semua Rekening</option>
            <option value="PERSONAL">Hanya Pribadi</option>
            <option value="SHARED">Hanya Bersama</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            value={monthsRange}
            onChange={(e) => setMonthsRange(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#1D4ED8]"
          >
            <option value={6}>6 Bulan</option>
            <option value={12}>12 Bulan</option>
          </select>
        </div>
      </div>

      {loading && !data ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-950/5">
              <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-slate-400">
                Pemasukan
              </p>
              <p className="text-lg sm:text-xl font-semibold text-emerald-700 font-mono-num mt-1.5 truncate">
                +{formatIDR(data?.summary.currentIncome ?? 0)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-950/5">
              <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-slate-400">
                Pengeluaran
              </p>
              <p className="text-lg sm:text-xl font-semibold text-rose-700 font-mono-num mt-1.5 truncate">
                -{formatIDR(data?.summary.currentExpense ?? 0)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-950/5">
              <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-slate-400">
                Arus Kas Bersih
              </p>
              <p className="text-lg sm:text-xl font-semibold text-[#0B1F4B] font-mono-num mt-1.5 truncate">
                {formatIDR(data?.summary.netCashflow ?? 0)}
              </p>
            </div>
            <div className="bg-gradient-to-br from-[#0B1F4B] to-[#1D4ED8] text-white rounded-2xl p-4 shadow-sm transition-all hover:-translate-y-0.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-blue-200">
                Rasio Tabungan
              </p>
              <p className="text-lg sm:text-xl font-semibold font-mono-num mt-1.5">
                {data?.summary.savingsRate ?? 0}%
              </p>
            </div>
          </div>

          {/* Monthly Cashflow Chart */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-[#0B1F4B]">
                Perbandingan Pemasukan, Pengeluaran &amp; Arus Kas Bersih
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Rentang {monthsRange} bulan terakhir — geser atau ketuk grafik untuk detail
              </p>
            </div>
            <CashflowChart
              data={data?.monthlySeries || []}
              showNetLine={true}
              height={280}
              allowModeSwitch={true}
            />
          </section>

          {/* Interactive Donut Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#0B1F4B]">
                  Komposisi Pengeluaran
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ketuk atau arahkan ke kategori untuk menyorot proporsi
                </p>
              </div>
              <InteractiveDonutChart
                data={data?.expenseBreakdown || []}
                totalLabel="Total Keluar"
                emptyText="Belum ada data pengeluaran pada bulan ini."
              />
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-[#0B1F4B]">
                  Komposisi Pemasukan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ketuk atau arahkan ke sumber pemasukan untuk menyorot proporsi
                </p>
              </div>
              <InteractiveDonutChart
                data={data?.incomeBreakdown || []}
                totalLabel="Total Masuk"
                emptyText="Belum ada data pemasukan pada bulan ini."
              />
            </section>
          </div>

          {/* Daily Activity Area Chart */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-[#0B1F4B]">
                Aktivitas Harian Bulan Ini
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pola pemasukan &amp; pengeluaran per tanggal
              </p>
            </div>
            <DailyActivityChart data={data?.dailyTrend || []} />
          </section>
        </>
      )}
    </div>
  );
}
