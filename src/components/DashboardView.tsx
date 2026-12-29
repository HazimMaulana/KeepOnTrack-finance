"use client";

import { useState } from "react";
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Users,
  User,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ChevronDown,
} from "lucide-react";
import type {
  AccountItem,
  AnalyticsResponse,
  TransactionItem,
} from "@/types/finance";
import { formatDateID, formatIDR, ACCOUNT_CATEGORY_LABELS } from "@/lib/format";
import { CategoryIcon } from "./CategoryIcon";
import { ProviderLogo } from "./ProviderLogos";
import { CashflowChart } from "./FinanceCharts";

interface DashboardViewProps {
  accounts: AccountItem[];
  transactions: TransactionItem[];
  analytics: AnalyticsResponse | null;
  onAddTransaction: (type?: "INCOME" | "EXPENSE" | "TRANSFER") => void;
  onNavigate: (
    tab: "dashboard" | "accounts" | "transactions" | "analytics" | "reports"
  ) => void;
}

type BalanceScope = "ALL" | "PERSONAL" | "SHARED";

export function DashboardView({
  accounts,
  transactions,
  analytics,
  onAddTransaction,
  onNavigate,
}: DashboardViewProps) {
  const [hideBalance, setHideBalance] = useState(false);
  const [scope, setScope] = useState<BalanceScope>("ALL");
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  const summary = analytics?.summary;
  const recentTxs = transactions.slice(0, 8);

  const totalBalance = summary?.totalBalance ?? 0;
  const personalBalance = summary?.personalBalance ?? 0;
  const sharedBalance = summary?.sharedBalance ?? 0;

  const displayedBalance =
    scope === "PERSONAL"
      ? personalBalance
      : scope === "SHARED"
      ? sharedBalance
      : totalBalance;

  const displayedAccountsCount =
    scope === "PERSONAL"
      ? accounts.filter((a) => a.type === "PERSONAL").length
      : scope === "SHARED"
      ? accounts.filter((a) => a.type === "SHARED").length
      : accounts.length;

  const positiveTotal = Math.max(personalBalance, 0) + Math.max(sharedBalance, 0);
  const personalPct =
    positiveTotal > 0 ? Math.round((Math.max(personalBalance, 0) / positiveTotal) * 100) : 50;
  const sharedPct = 100 - personalPct;

  const savingsRate = summary?.savingsRate ?? 0;
  const masked = (val: number) => (hideBalance ? "Rp ••••••••" : formatIDR(val));

  return (
    <div className="space-y-6">
      {/* Interactive Hero Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Blue Hero Balance Card */}
        <section className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1F4B] via-[#173B8F] to-[#1D4ED8] text-white p-6 sm:p-7 shadow-lg shadow-blue-950/15 transition-all">
          {/* Subtle architectural diagonal geometry echoing Option 1 K-Monogram */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 260"
            className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-[0.09]"
            fill="none"
          >
            <path d="M190 0H240L120 260H70L190 0Z" fill="#FFFFFF" />
            <path d="M270 0H330L210 260H150L270 0Z" fill="#93C5FD" />
            <path d="M355 0H400L280 260H235L355 0Z" fill="#FFFFFF" />
          </svg>

          <div className="relative z-10 flex flex-col justify-between h-full gap-6">
            {/* Top Bar: Scope Switcher + Privacy Eye */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-1 backdrop-blur-xs">
                {(
                  [
                    ["ALL", "Semua"],
                    ["PERSONAL", "Pribadi"],
                    ["SHARED", "Bersama"],
                  ] as const
                ).map(([key, label]) => {
                  const active = scope === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setScope(key)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-white text-[#0B1F4B] shadow-xs"
                          : "text-blue-100 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                title={hideBalance ? "Tampilkan saldo" : "Sembunyikan saldo"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-xs font-medium text-blue-50 transition cursor-pointer"
              >
                {hideBalance ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Tampilkan</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Sembunyikan</span>
                  </>
                )}
              </button>
            </div>

            {/* Balance Figure + Quick Actions */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-200">
                  {scope === "PERSONAL"
                    ? "Total Saldo Rekening Pribadi"
                    : scope === "SHARED"
                    ? "Total Saldo Rekening Bersama"
                    : "Total Saldo Tercatat"}
                </p>
                <h1 className="text-3xl sm:text-[40px] font-semibold tracking-[-0.025em] leading-tight font-mono-num mt-1">
                  {masked(displayedBalance)}
                </h1>
                <p className="text-xs text-blue-200/90 mt-1">
                  Dari {displayedAccountsCount} rekening aktif • Arus kas bersih bulan ini{" "}
                  <span className="font-semibold text-white font-mono-num">
                    {hideBalance
                      ? "Rp •••••"
                      : `${(summary?.netCashflow ?? 0) >= 0 ? "+" : ""}${formatIDR(
                          summary?.netCashflow ?? 0
                        )}`}
                  </span>
                </p>
              </div>

              {/* Direct Quick Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddTransaction("EXPENSE")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-blue-50 text-[#0B1F4B] font-semibold text-xs px-3.5 py-2.5 shadow-sm transition active:scale-[0.97] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  Pengeluaran
                </button>
                <button
                  type="button"
                  onClick={() => onAddTransaction("INCOME")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold text-xs px-3.5 py-2.5 transition active:scale-[0.97] cursor-pointer"
                >
                  <ArrowDownLeft className="h-3.5 w-3.5 text-sky-200" />
                  Pemasukan
                </button>
                <button
                  type="button"
                  onClick={() => onAddTransaction("TRANSFER")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-blue-50 font-semibold text-xs px-3 py-2.5 transition active:scale-[0.97] cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Transfer
                </button>
              </div>
            </div>

            {/* Interactive Split Cards + Proportion Bar */}
            <div className="space-y-2.5 pt-3 border-t border-white/15">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setScope(scope === "PERSONAL" ? "ALL" : "PERSONAL")}
                  className={`text-left rounded-xl px-3.5 py-2.5 border transition cursor-pointer ${
                    scope === "PERSONAL"
                      ? "bg-white/20 border-white/40"
                      : "bg-white/10 hover:bg-white/15 border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-blue-100">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <User className="h-3.5 w-3.5 text-sky-200" />
                      Pribadi
                    </span>
                    <span className="font-mono-num text-blue-200">{personalPct}%</span>
                  </div>
                  <p className="text-sm sm:text-base font-semibold font-mono-num mt-1">
                    {masked(personalBalance)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setScope(scope === "SHARED" ? "ALL" : "SHARED")}
                  className={`text-left rounded-xl px-3.5 py-2.5 border transition cursor-pointer ${
                    scope === "SHARED"
                      ? "bg-white/20 border-white/40"
                      : "bg-white/10 hover:bg-white/15 border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-blue-100">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Users className="h-3.5 w-3.5 text-sky-200" />
                      Bersama
                    </span>
                    <span className="font-mono-num text-blue-200">{sharedPct}%</span>
                  </div>
                  <p className="text-sm sm:text-base font-semibold font-mono-num mt-1">
                    {masked(sharedBalance)}
                  </p>
                </button>
              </div>

              {/* Allocation Bar */}
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden flex">
                <div
                  className="h-full bg-white transition-all duration-500"
                  style={{ width: `${personalPct}%` }}
                />
                <div
                  className="h-full bg-sky-300 transition-all duration-500"
                  style={{ width: `${sharedPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right Interactive KPI Column */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Monthly Income Card */}
          <div
            onClick={() => onNavigate("transactions")}
            className="group bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-950/5 cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Pemasukan Bulan Ini
              </span>
              <span className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center group-hover:scale-105 transition">
                <ArrowDownLeft className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3">
              <p className="text-2xl font-semibold text-[#0B1F4B] font-mono-num">
                {hideBalance ? "Rp •••••••" : formatIDR(summary?.currentIncome ?? 0)}
              </p>
              <div className="flex items-center justify-between mt-2">
                {summary?.incomeChangePct !== null &&
                summary?.incomeChangePct !== undefined ? (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      summary.incomeChangePct >= 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {summary.incomeChangePct >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {summary.incomeChangePct >= 0 ? "+" : ""}
                    {summary.incomeChangePct}% vs bln lalu
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Periode berjalan</span>
                )}
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#1D4ED8] transition" />
              </div>
            </div>
          </div>

          {/* Monthly Expense + Savings Rate Card */}
          <div
            onClick={() => onNavigate("analytics")}
            className="group bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-950/5 cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Pengeluaran Bulan Ini
              </span>
              <span className="h-8 w-8 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 flex items-center justify-center group-hover:scale-105 transition">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3">
              <p className="text-2xl font-semibold text-[#0B1F4B] font-mono-num">
                {hideBalance ? "Rp •••••••" : formatIDR(summary?.currentExpense ?? 0)}
              </p>

              {/* Interactive Savings Rate Meter */}
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                    <PiggyBank className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    Rasio Tabungan
                  </span>
                  <span className="font-semibold text-[#1D4ED8] font-mono-num">
                    {savingsRate}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1D4ED8] transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(savingsRate, 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle 12-Col Grid: Cashflow Chart + Accounts Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cashflow Chart */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0B1F4B]">
                Arus Kas 6 Bulan Terakhir
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan pemasukan dan pengeluaran bulanan
              </p>
            </div>
            <button
              onClick={() => onNavigate("analytics")}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Analisis <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <CashflowChart
            data={analytics?.monthlySeries || []}
            showNetLine={false}
            height={240}
            allowModeSwitch={true}
          />
        </section>

        {/* Interactive Mini Account Cards */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0B1F4B]">Rekening Aktif</h3>
              <p className="text-xs text-slate-500">Pribadi &amp; bersama</p>
            </div>
            <button
              onClick={() => onNavigate("accounts")}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Kelola <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {accounts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Belum ada rekening tercatat.
              </div>
            ) : (
              accounts.slice(0, 4).map((acc) => {
                const sharePct =
                  positiveTotal > 0
                    ? Math.round((Math.max(acc.currentBalance, 0) / positiveTotal) * 100)
                    : 0;
                return (
                  <div
                    key={acc.id}
                    onClick={() => onNavigate("accounts")}
                    className="group rounded-xl border border-slate-200/90 hover:border-blue-300 bg-[#fcfdff] hover:bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-sm cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ProviderLogo icon={acc.icon} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-slate-900 truncate">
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
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {ACCOUNT_CATEGORY_LABELS[acc.category] || acc.category}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-[#0B1F4B] font-mono-num">
                          {masked(acc.currentBalance)}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono-num">
                          {sharePct}% porsi
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Transactions — Tap-to-Expand Rectangular Cards */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0B1F4B]">Transaksi Terbaru</h3>
            <p className="text-xs text-slate-500">
              Ketuk kartu transaksi untuk melihat detail lengkap
            </p>
          </div>
          <button
            onClick={() => onNavigate("transactions")}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            Semua <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Belum ada transaksi tercatat pada periode ini.
          </div>
        ) : (
          <div className="space-y-2">
            {recentTxs.map((tx) => {
              const isIncome = tx.type === "INCOME";
              const isTransfer = tx.type === "TRANSFER";
              const expanded = expandedTxId === tx.id;

              return (
                <div
                  key={tx.id}
                  className={`rounded-xl border transition-all overflow-hidden ${
                    expanded
                      ? "border-blue-300 bg-white shadow-xs"
                      : "border-slate-200/90 hover:border-blue-200 bg-[#fcfdff] hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedTxId(expanded ? null : tx.id)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-9 w-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{
                          backgroundColor: isTransfer
                            ? "#1D4ED8"
                            : tx.category?.color || "#1D4ED8",
                        }}
                      >
                        {isTransfer ? (
                          <ArrowLeftRight className="h-4 w-4" />
                        ) : (
                          <CategoryIcon name={tx.category?.icon} className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {tx.description}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {formatDateID(tx.date)} • {tx.account.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <p
                        className={`text-xs sm:text-sm font-semibold font-mono-num ${
                          isIncome
                            ? "text-emerald-700"
                            : isTransfer
                            ? "text-[#1D4ED8]"
                            : "text-slate-900"
                        }`}
                      >
                        {isIncome ? "+" : isTransfer ? "" : "-"}
                        {masked(tx.amount)}
                      </p>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                          expanded ? "rotate-180 text-[#1D4ED8]" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {expanded && (
                    <div className="px-4 py-3 bg-[#f8fafc] border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Kategori
                        </p>
                        <p className="font-medium text-slate-800 mt-0.5">
                          {isTransfer
                            ? "Transfer Antar Rekening"
                            : tx.category?.name || "Tanpa Kategori"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Tipe
                        </p>
                        <p className="font-medium text-slate-800 mt-0.5">
                          {isIncome
                            ? "Pemasukan"
                            : isTransfer
                            ? "Transfer"
                            : "Pengeluaran"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Rekening
                        </p>
                        <p className="font-medium text-slate-800 mt-0.5">
                          {isTransfer && tx.toAccount
                            ? `${tx.account.name} → ${tx.toAccount.name}`
                            : `${tx.account.name} (${
                                tx.account.type === "SHARED" ? "Bersama" : "Pribadi"
                              })`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Dicatat Oleh
                        </p>
                        <p className="font-medium text-slate-800 mt-0.5">
                          {tx.createdBy.name}
                        </p>
                      </div>
                      {tx.notes && (
                        <div className="col-span-2">
                          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                            Catatan
                          </p>
                          <p className="text-slate-600 mt-0.5">{tx.notes}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
