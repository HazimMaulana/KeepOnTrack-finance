"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Tags,
  Pencil,
  Trash2,
  ArrowLeftRight,
  ChevronDown,
  Users,
} from "lucide-react";
import type { AccountItem, CategoryItem, TransactionItem } from "@/types/finance";
import { formatDateID, formatIDR } from "@/lib/format";
import { CategoryIcon } from "./CategoryIcon";

interface TransactionsViewProps {
  transactions: TransactionItem[];
  accounts: AccountItem[];
  categories: CategoryItem[];
  selectedMonth: string;
  onMonthChange: (m: string) => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: TransactionItem) => void;
  onManageCategories: () => void;
  onRefresh: () => void;
}

export function TransactionsView({
  transactions,
  accounts,
  categories,
  selectedMonth,
  onMonthChange,
  onAddTransaction,
  onEditTransaction,
  onManageCategories,
  onRefresh,
}: TransactionsViewProps) {
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (accountFilter !== "ALL") {
        if (tx.accountId !== accountFilter && tx.toAccountId !== accountFilter) {
          return false;
        }
      }
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "ALL" && tx.categoryId !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          tx.description.toLowerCase().includes(q) ||
          (tx.notes || "").toLowerCase().includes(q) ||
          (tx.category?.name || "").toLowerCase().includes(q) ||
          tx.account.name.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [transactions, accountFilter, typeFilter, categoryFilter, search]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === "INCOME") income += tx.amount;
      if (tx.type === "EXPENSE") expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  async function handleDelete(tx: TransactionItem) {
    if (!confirm(`Hapus transaksi "${tx.description}"?`)) return;
    await fetch(`/api/transactions/${tx.id}`, { method: "DELETE" });
    onRefresh();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0B1F4B]">
            Catatan Transaksi
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ketuk kartu transaksi untuk membuka detail lengkap, edit, atau hapus
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onManageCategories}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 text-slate-800 font-semibold text-xs px-3.5 py-2.5 transition cursor-pointer"
          >
            <Tags className="h-3.5 w-3.5 text-[#1D4ED8]" />
            Kategori
          </button>
          <button
            onClick={onAddTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs px-4 py-2.5 shadow-sm transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Catat Baru
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari deskripsi..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
        />

        <select
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
        >
          <option value="ALL">Semua Rekening</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.type === "SHARED" ? "Bersama" : "Pribadi"})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
        >
          <option value="ALL">Semua Tipe</option>
          <option value="INCOME">Pemasukan</option>
          <option value="EXPENSE">Pengeluaran</option>
          <option value="TRANSFER">Transfer</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
        >
          <option value="ALL">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.type === "INCOME" ? "Masuk" : "Keluar"})
            </option>
          ))}
        </select>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
            Pemasukan
          </p>
          <p className="text-xs sm:text-base font-semibold text-emerald-700 font-mono-num mt-0.5 truncate">
            +{formatIDR(totals.income)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
            Pengeluaran
          </p>
          <p className="text-xs sm:text-base font-semibold text-rose-700 font-mono-num mt-0.5 truncate">
            -{formatIDR(totals.expense)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-slate-400">
            Selisih
          </p>
          <p className="text-xs sm:text-base font-semibold text-[#0B1F4B] font-mono-num mt-0.5 truncate">
            {formatIDR(totals.net)}
          </p>
        </div>
      </div>

      {/* Rectangular Tap-to-Expand Cards (Zero Horizontal Scroll) */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
          Tidak ada transaksi yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((tx) => {
            const isIncome = tx.type === "INCOME";
            const isTransfer = tx.type === "TRANSFER";
            const expanded = expandedId === tx.id;

            return (
              <div
                key={tx.id}
                className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                  expanded
                    ? "border-blue-300 shadow-md shadow-blue-950/5"
                    : "border-slate-200 hover:border-blue-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : tx.id)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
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
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {tx.description}
                        </p>
                        {tx.account.type === "SHARED" && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200/70 px-1.5 py-0.5 rounded-md shrink-0">
                            <Users className="h-2.5 w-2.5" />
                            Bersama
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {formatDateID(tx.date)} • {tx.account.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <p
                      className={`text-sm font-semibold font-mono-num ${
                        isIncome
                          ? "text-emerald-700"
                          : isTransfer
                          ? "text-[#1D4ED8]"
                          : "text-slate-900"
                      }`}
                    >
                      {isIncome ? "+" : isTransfer ? "" : "-"}
                      {formatIDR(tx.amount)}
                    </p>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                        expanded ? "rotate-180 text-[#1D4ED8]" : ""
                      }`}
                    />
                  </div>
                </button>

                {expanded && (
                  <div className="px-4 py-3.5 bg-[#f8fafc] border-t border-slate-100 space-y-3 animate-expand-in">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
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
                          Tipe Transaksi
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
                            Catatan Tambahan
                          </p>
                          <p className="text-slate-600 mt-0.5">{tx.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-300 hover:text-[#1D4ED8] text-slate-700 text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
