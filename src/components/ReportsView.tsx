"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FileSpreadsheet,
  Download,
  Search,
  Loader2,
  Users,
  User,
  ChevronDown,
  ArrowLeftRight,
  CalendarDays,
} from "lucide-react";
import type { AccountItem, MonthlyReportResponse } from "@/types/finance";
import { formatDateID, formatIDR } from "@/lib/format";

interface ReportsViewProps {
  accounts: AccountItem[];
  selectedMonth: string;
  onMonthChange: (m: string) => void;
  dataVersion?: number;
}

const reportCache = new Map<string, MonthlyReportResponse>();

export function ReportsView({
  accounts,
  selectedMonth,
  onMonthChange,
  dataVersion = 0,
}: ReportsViewProps) {
  const [accountFilter, setAccountFilter] = useState("ALL");
  const cacheKey = `${dataVersion}:${selectedMonth}:${accountFilter}`;
  const [report, setReport] = useState<MonthlyReportResponse | null>(
    () => reportCache.get(cacheKey) ?? null
  );
  const [loading, setLoading] = useState(() => !reportCache.has(cacheKey));
  const [tableSearch, setTableSearch] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<
    "detail" | "daily" | "category" | "account"
  >("detail");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  function buildQueryParams() {
    const params = new URLSearchParams({ month: selectedMonth });
    if (accountFilter === "PERSONAL" || accountFilter === "SHARED") {
      params.set("accountType", accountFilter);
    } else if (accountFilter !== "ALL") {
      params.set("accountId", accountFilter);
    }
    return params.toString();
  }

  useEffect(() => {
    const cached = reportCache.get(cacheKey);
    if (cached) {
      setReport(cached);
      setLoading(false);
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/reports/monthly?${buildQueryParams()}`);
        if (res.ok && active) {
          const json: MonthlyReportResponse = await res.json();
          reportCache.set(cacheKey, json);
          setReport(json);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth, accountFilter, cacheKey]);

  const filteredRows = useMemo(() => {
    if (!report) return [];
    if (!tableSearch.trim()) return report.rows;
    const q = tableSearch.toLowerCase();
    return report.rows.filter(
      (r) =>
        r.description.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q) ||
        r.accountName.toLowerCase().includes(q) ||
        r.createdByName.toLowerCase().includes(q)
    );
  }, [report, tableSearch]);

  const dailySummary = useMemo(() => {
    if (!report) {
      return {
        days: [] as Array<{
          dateKey: string;
          dateLabel: string;
          income: number;
          expense: number;
          net: number;
          count: number;
          rows: MonthlyReportResponse["rows"];
        }>,
        avgDailyExpense: 0,
        highestExpenseDay: null as { dateLabel: string; expense: number } | null,
        activeDays: 0,
      };
    }

    const dayMap = new Map<
      string,
      {
        dateKey: string;
        dateLabel: string;
        income: number;
        expense: number;
        net: number;
        count: number;
        rows: MonthlyReportResponse["rows"];
      }
    >();

    for (const row of report.rows) {
      const dateKey = String(row.date).slice(0, 10);
      let entry = dayMap.get(dateKey);
      if (!entry) {
        const d = new Date(`${dateKey}T12:00:00Z`);
        const dateLabel = new Intl.DateTimeFormat("id-ID", {
          weekday: "long",
          day: "2-digit",
          month: "short",
          year: "numeric",
        }).format(d);
        entry = {
          dateKey,
          dateLabel,
          income: 0,
          expense: 0,
          net: 0,
          count: 0,
          rows: [],
        };
        dayMap.set(dateKey, entry);
      }
      entry.income += row.incomeAmount;
      entry.expense += row.expenseAmount;
      entry.net = entry.income - entry.expense;
      entry.count += 1;
      entry.rows.push(row);
    }

    const days = Array.from(dayMap.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    );
    const expenseDays = days.filter((d) => d.expense > 0);
    const totalExpense = expenseDays.reduce((s, d) => s + d.expense, 0);
    const avgDailyExpense =
      expenseDays.length > 0 ? Math.round(totalExpense / expenseDays.length) : 0;

    let highestExpenseDay: { dateLabel: string; expense: number } | null = null;
    for (const d of expenseDays) {
      if (!highestExpenseDay || d.expense > highestExpenseDay.expense) {
        highestExpenseDay = { dateLabel: d.dateLabel, expense: d.expense };
      }
    }

    return {
      days,
      avgDailyExpense,
      highestExpenseDay,
      activeDays: days.length,
    };
  }, [report]);

  function handleExportExcel() {
    window.location.href = `/api/reports/export?${buildQueryParams()}`;
  }

  function toggleExpand(key: string) {
    setExpandedKey((prev) => (prev === key ? null : key));
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0B1F4B]">
            Laporan Bulanan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ketuk kartu untuk melihat detail lengkap, atau unduh langsung ke Excel (.xlsx)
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
            <option value="PERSONAL">Rekening Pribadi</option>
            <option value="SHARED">Rekening Bersama</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs px-4 py-2.5 shadow-sm transition cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Unduh Excel (.xlsx)
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {loading && !report ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
        </div>
      ) : (
        <>
          {/* Monthly Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1F4B] via-[#173B8F] to-[#1D4ED8] text-white p-5 sm:p-6 shadow-md shadow-blue-950/10">
            <svg
              aria-hidden="true"
              viewBox="0 0 360 180"
              className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-[0.09]"
              fill="none"
            >
              <path d="M160 0H205L110 180H65L160 0Z" fill="#FFFFFF" />
              <path d="M235 0H285L190 180H140L235 0Z" fill="#93C5FD" />
            </svg>
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-blue-200">
                  Periode Laporan
                </p>
                <h2 className="text-2xl font-semibold mt-0.5">{report?.monthLabel}</h2>
                <p className="text-xs text-blue-200 mt-1 font-mono-num">
                  {report?.summary.transactionCount ?? 0} transaksi tercatat
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 sm:px-4 sm:py-3 backdrop-blur-xs">
                  <p className="text-[10px] sm:text-[11px] text-blue-200">Pemasukan</p>
                  <p className="text-xs sm:text-base font-semibold font-mono-num mt-0.5 truncate">
                    +{formatIDR(report?.summary.totalIncome ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 sm:px-4 sm:py-3 backdrop-blur-xs">
                  <p className="text-[10px] sm:text-[11px] text-blue-200">Pengeluaran</p>
                  <p className="text-xs sm:text-base font-semibold font-mono-num mt-0.5 truncate">
                    -{formatIDR(report?.summary.totalExpense ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/15 border border-white/25 px-3 py-2.5 sm:px-4 sm:py-3 backdrop-blur-xs">
                  <p className="text-[10px] sm:text-[11px] text-sky-200">Bersih</p>
                  <p className="text-xs sm:text-base font-semibold font-mono-num mt-0.5 truncate text-white">
                    {formatIDR(report?.summary.netCashflow ?? 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Tab Controls + Search */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-4 sm:flex items-center gap-1 w-full sm:w-auto">
              {(
                [
                  ["detail", "Transaksi"],
                  ["daily", "Harian"],
                  ["category", "Kategori"],
                  ["account", "Rekening"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => {
                    setActiveSubTab(id);
                    setExpandedKey(null);
                  }}
                  className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer text-center ${
                    activeSubTab === id
                      ? "bg-[#0B1F4B] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeSubTab === "detail" && (
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Cari transaksi..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
                />
              </div>
            )}
          </div>

          {/* TAB 1: DETAIL TRANSAKSI — Portrait Rectangular Expandable Cards */}
          {activeSubTab === "detail" && (
            <div className="space-y-2.5">
              {filteredRows.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                  Tidak ada transaksi pada periode ini.
                </div>
              ) : (
                <>
                  {filteredRows.map((row) => {
                    const key = `row-${row.id}`;
                    const expanded = expandedKey === key;
                    const isIncome = row.incomeAmount > 0 && row.expenseAmount === 0;
                    const isTransfer = row.type === "TRANSFER";

                    return (
                      <div
                        key={row.id}
                        className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                          expanded
                            ? "border-blue-300 shadow-md shadow-blue-950/5"
                            : "border-slate-200 hover:border-blue-200"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleExpand(key)}
                          className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{
                                backgroundColor: isTransfer
                                  ? "#1D4ED8"
                                  : row.categoryColor,
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {row.description}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {formatDateID(row.date)} • {row.categoryName}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <p
                                className={`text-sm font-semibold font-mono-num ${
                                  isIncome
                                    ? "text-emerald-700"
                                    : isTransfer
                                    ? "text-[#1D4ED8]"
                                    : "text-rose-700"
                                }`}
                              >
                                {isIncome ? "+" : isTransfer ? "" : "-"}
                                {formatIDR(row.amount)}
                              </p>
                            </div>
                            <ChevronDown
                              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                                expanded ? "rotate-180 text-[#1D4ED8]" : ""
                              }`}
                            />
                          </div>
                        </button>

                        {expanded && (
                          <div className="px-4 py-3.5 bg-[#f8fafc] border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs animate-expand-in">
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Rekening
                              </p>
                              <p className="font-medium text-slate-800 mt-0.5 inline-flex items-center gap-1">
                                {row.accountType === "SHARED" ? (
                                  <Users className="h-3 w-3 text-[#1D4ED8]" />
                                ) : (
                                  <User className="h-3 w-3 text-slate-400" />
                                )}
                                {row.toAccountName
                                  ? `${row.accountName} → ${row.toAccountName}`
                                  : row.accountName}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Dicatat Oleh
                              </p>
                              <p className="font-medium text-slate-800 mt-0.5">
                                {row.createdByName}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Pemasukan / Pengeluaran
                              </p>
                              <p className="font-semibold font-mono-num mt-0.5">
                                {row.incomeAmount > 0 ? (
                                  <span className="text-emerald-700">
                                    +{formatIDR(row.incomeAmount)}
                                  </span>
                                ) : row.expenseAmount > 0 ? (
                                  <span className="text-rose-700">
                                    -{formatIDR(row.expenseAmount)}
                                  </span>
                                ) : (
                                  <span className="text-[#1D4ED8] inline-flex items-center gap-1">
                                    <ArrowLeftRight className="h-3 w-3" /> Transfer Internal
                                  </span>
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Saldo Berjalan (Bulan Ini)
                              </p>
                              <p className="font-semibold text-[#0B1F4B] font-mono-num mt-0.5">
                                {formatIDR(row.runningNet)}
                              </p>
                            </div>
                            {row.notes && (
                              <div className="col-span-2">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                  Catatan
                                </p>
                                <p className="text-slate-600 mt-0.5">{row.notes}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Total Footer Card */}
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3.5 flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[#0B1F4B]">
                      Total Arus Kas Bersih
                    </span>
                    <span className="text-sm font-semibold text-[#0B1F4B] font-mono-num">
                      {formatIDR(report?.summary.netCashflow ?? 0)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 1B: REKAP HARIAN — Pengeluaran & Pemasukan Per Tanggal */}
          {activeSubTab === "daily" && (
            <div className="space-y-3">
              {dailySummary.days.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                  Belum ada rekapan harian pada bulan ini.
                </div>
              ) : (
                <>
                  {/* Daily Metrics Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                      <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
                        Rata-rata Keluar / Hari Aktif
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-rose-700 font-mono-num mt-0.5">
                        -{formatIDR(dailySummary.avgDailyExpense)}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                      <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
                        Pengeluaran Tertinggi
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-[#0B1F4B] font-mono-num mt-0.5 truncate">
                        {dailySummary.highestExpenseDay
                          ? formatIDR(dailySummary.highestExpenseDay.expense)
                          : "Rp 0"}
                      </p>
                      {dailySummary.highestExpenseDay && (
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                          {dailySummary.highestExpenseDay.dateLabel}
                        </p>
                      )}
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                      <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
                        Hari Aktif Transaksi
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-[#1D4ED8] font-mono-num mt-0.5">
                        {dailySummary.activeDays} hari
                      </p>
                    </div>
                  </div>

                  {/* Per-Day Expandable Cards */}
                  <div className="space-y-2.5">
                    {dailySummary.days.map((day) => {
                      const key = `day-${day.dateKey}`;
                      const expanded = expandedKey === key;

                      return (
                        <div
                          key={key}
                          className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                            expanded
                              ? "border-blue-300 shadow-md shadow-blue-950/5"
                              : "border-slate-200 hover:border-blue-200"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleExpand(key)}
                            className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="h-9 w-9 rounded-xl bg-blue-50 border border-blue-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                                <CalendarDays className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {day.dateLabel}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {day.count} transaksi
                                  {day.income > 0 && (
                                    <span className="text-emerald-700 font-medium font-mono-num">
                                      {" "}
                                      • Masuk +{formatIDR(day.income)}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <p className="text-[10px] text-slate-400">Pengeluaran</p>
                                <p
                                  className={`text-sm font-semibold font-mono-num ${
                                    day.expense > 0 ? "text-rose-700" : "text-slate-400"
                                  }`}
                                >
                                  {day.expense > 0 ? `-${formatIDR(day.expense)}` : "Rp 0"}
                                </p>
                              </div>
                              <ChevronDown
                                className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                                  expanded ? "rotate-180 text-[#1D4ED8]" : ""
                                }`}
                              />
                            </div>
                          </button>

                          {expanded && (
                            <div className="px-4 py-3 bg-[#f8fafc] border-t border-slate-100 space-y-2 animate-expand-in">
                              {day.rows.map((row) => {
                                const isIncome =
                                  row.incomeAmount > 0 && row.expenseAmount === 0;
                                const isTransfer = row.type === "TRANSFER";
                                return (
                                  <div
                                    key={row.id}
                                    className="rounded-xl bg-white border border-slate-200/80 px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        className="h-2.5 w-2.5 rounded-full shrink-0"
                                        style={{
                                          backgroundColor: isTransfer
                                            ? "#1D4ED8"
                                            : row.categoryColor,
                                        }}
                                      />
                                      <div className="min-w-0">
                                        <p className="font-semibold text-slate-900 truncate">
                                          {row.description}
                                        </p>
                                        <p className="text-[11px] text-slate-500 truncate">
                                          {row.categoryName} • {row.accountName}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`font-semibold font-mono-num shrink-0 ${
                                        isIncome
                                          ? "text-emerald-700"
                                          : isTransfer
                                          ? "text-[#1D4ED8]"
                                          : "text-rose-700"
                                      }`}
                                    >
                                      {isIncome ? "+" : isTransfer ? "" : "-"}
                                      {formatIDR(row.amount)}
                                    </span>
                                  </div>
                                );
                              })}

                              <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
                                <span className="text-slate-500 font-medium">
                                  Selisih Hari Ini
                                </span>
                                <span
                                  className={`font-semibold font-mono-num ${
                                    day.net >= 0 ? "text-emerald-700" : "text-rose-700"
                                  }`}
                                >
                                  {day.net >= 0 ? "+" : ""}
                                  {formatIDR(day.net)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: RINGKASAN KATEGORI — Portrait Rectangular Expandable Cards */}
          {activeSubTab === "category" && (
            <div className="space-y-2.5">
              {(report?.categorySummary.length ?? 0) === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                  Belum ada data kategori pada bulan ini.
                </div>
              ) : (
                report?.categorySummary.map((cat, idx) => {
                  const key = `cat-${idx}`;
                  const expanded = expandedKey === key;
                  const isIncome = cat.type === "INCOME";

                  return (
                    <div
                      key={key}
                      className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                        expanded
                          ? "border-blue-300 shadow-md shadow-blue-950/5"
                          : "border-slate-200 hover:border-blue-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpand(key)}
                        className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {cat.name}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {isIncome ? "Pemasukan" : "Pengeluaran"} • {cat.count} transaksi
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <p
                              className={`text-sm font-semibold font-mono-num ${
                                isIncome ? "text-emerald-700" : "text-slate-900"
                              }`}
                            >
                              {formatIDR(cat.total)}
                            </p>
                            <p className="text-[11px] font-semibold text-[#1D4ED8] font-mono-num">
                              {cat.percentage}%
                            </p>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                              expanded ? "rotate-180 text-[#1D4ED8]" : ""
                            }`}
                          />
                        </div>
                      </button>

                      {expanded && (
                        <div className="px-4 py-3.5 bg-[#f8fafc] border-t border-slate-100 space-y-2.5 text-xs">
                          <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(cat.percentage, 100)}%`,
                                backgroundColor: cat.color,
                              }}
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Tipe
                              </p>
                              <p className="font-medium text-slate-800 mt-0.5">
                                {isIncome ? "Pemasukan" : "Pengeluaran"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Jumlah
                              </p>
                              <p className="font-medium text-slate-800 mt-0.5 font-mono-num">
                                {cat.count} kali
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Rata-rata
                              </p>
                              <p className="font-semibold text-[#0B1F4B] mt-0.5 font-mono-num">
                                {formatIDR(cat.count > 0 ? cat.total / cat.count : 0)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: RINGKASAN REKENING — Portrait Rectangular Expandable Cards */}
          {activeSubTab === "account" && (
            <div className="space-y-2.5">
              {report?.accountSummary.map((acc) => {
                const key = `acc-${acc.id}`;
                const expanded = expandedKey === key;

                return (
                  <div
                    key={acc.id}
                    className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                      expanded
                        ? "border-blue-300 shadow-md shadow-blue-950/5"
                        : "border-slate-200 hover:border-blue-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(key)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {acc.name}
                          </p>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                              acc.type === "SHARED"
                                ? "bg-sky-50 text-sky-700 border border-sky-200/70"
                                : "bg-blue-50 text-blue-700 border border-blue-200/70"
                            }`}
                          >
                            {acc.type === "SHARED" ? "Bersama" : "Pribadi"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {acc.count} transaksi bulan ini
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400">Selisih Bersih</p>
                          <p className="text-sm font-semibold text-[#0B1F4B] font-mono-num">
                            {formatIDR(acc.net)}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                            expanded ? "rotate-180 text-[#1D4ED8]" : ""
                          }`}
                        />
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-4 py-3.5 bg-[#f8fafc] border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                            Total Pemasukan
                          </p>
                          <p className="font-semibold text-emerald-700 font-mono-num mt-0.5">
                            +{formatIDR(acc.income)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                            Total Pengeluaran
                          </p>
                          <p className="font-semibold text-rose-700 font-mono-num mt-0.5">
                            -{formatIDR(acc.expense)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
