"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LayoutGrid,
  Wallet,
  ArrowLeftRight,
  BarChart3,
  FileSpreadsheet,
  Plus,
  LogOut,
  Download,
  RefreshCw,
  Pencil,
  X,
  Loader2,
} from "lucide-react";
import type {
  AccountItem,
  AnalyticsResponse,
  CategoryItem,
  TransactionItem,
  UserInfo,
} from "@/types/finance";
import { BrandLogo } from "./BrandLogo";
import { AuthScreen } from "./AuthScreen";
import { DashboardView } from "./DashboardView";
import { AccountsView } from "./AccountsView";
import { TransactionsView } from "./TransactionsView";
import { AnalyticsView } from "./AnalyticsView";
import { ReportsView } from "./ReportsView";
import { TransactionModal } from "./TransactionModal";
import { AccountModal } from "./AccountModal";
import { CategoryModal } from "./CategoryModal";

type NavTab = "dashboard" | "accounts" | "transactions" | "analytics" | "reports";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "dashboard", label: "Ringkasan", shortLabel: "Ringkasan", icon: LayoutGrid },
  { id: "accounts", label: "Rekening", shortLabel: "Rekening", icon: Wallet },
  { id: "transactions", label: "Transaksi", shortLabel: "Transaksi", icon: ArrowLeftRight },
  { id: "analytics", label: "Analisis", shortLabel: "Analisis", icon: BarChart3 },
  { id: "reports", label: "Laporan Bulanan", shortLabel: "Laporan", icon: FileSpreadsheet },
];

export function FinanceApp({ initialUser }: { initialUser: UserInfo | null }) {
  const [user, setUser] = useState<UserInfo | null>(initialUser);
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultType, setTxDefaultType] = useState<"INCOME" | "EXPENSE" | "TRANSFER">("EXPENSE");
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);

  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState(initialUser?.name || "");
  const [profileColor, setProfileColor] = useState(initialUser?.avatarColor || "#0B1F4B");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const [accRes, catRes, txRes, anaRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/categories"),
        fetch(`/api/transactions?month=${selectedMonth}&limit=200`),
        fetch(`/api/analytics?month=${selectedMonth}&months=6`),
      ]);

      if (accRes.status === 401) {
        setUser(null);
        return;
      }

      const [accData, catData, txData, anaData] = await Promise.all([
        accRes.json(),
        catRes.json(),
        txRes.json(),
        anaRes.json(),
      ]);

      setAccounts(accData.accounts || []);
      setCategories(catData.categories || []);
      setTransactions(txData.transactions || []);
      setAnalytics(anaData || null);
    } finally {
      setRefreshing(false);
    }
  }, [user, selectedMonth]);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user, loadAllData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setAccounts([]);
    setTransactions([]);
    setAnalytics(null);
  }

  async function handleInstallPwa() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  }

  function openProfileModal() {
    if (!user) return;
    setProfileName(user.name);
    setProfileColor(user.avatarColor);
    setProfileError("");
    setProfileModalOpen(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError("");
    setProfileSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profileName, avatarColor: profileColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || "Gagal menyimpan profil");
        return;
      }
      setUser(data.user);
      setProfileModalOpen(false);
      loadAllData();
    } catch {
      setProfileError("Koneksi gagal");
    } finally {
      setProfileSaving(false);
    }
  }

  if (!user) {
    return <AuthScreen onSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col lg:flex-row">
      {/* Desktop Sidebar — Swiss Hairline */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center">
          <BrandLogo />
        </div>

        <div className="p-3.5">
          <button
            onClick={() => {
              setEditingTx(null);
              setTxDefaultType("EXPENSE");
              setTxModalOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs py-2.5 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Catat Transaksi
          </button>
        </div>

        <nav className="flex-1 px-2.5 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? "bg-blue-50/80 text-[#1D4ED8] font-semibold"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#1D4ED8]" />
                )}
                <Icon
                  className={`h-4 w-4 ${active ? "text-[#1D4ED8]" : "text-slate-400"}`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2">
          {installPrompt && (
            <button
              onClick={handleInstallPwa}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-blue-700 font-medium text-xs py-2 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Install PWA
            </button>
          )}
          <div className="flex items-center justify-between gap-2 px-1.5 py-1">
            <button
              type="button"
              onClick={openProfileModal}
              title="Edit nama tampilan"
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-lg hover:bg-slate-100/80 px-1.5 py-1 transition cursor-pointer group"
            >
              <div
                className="h-7 w-7 rounded-md text-white flex items-center justify-center text-[11px] font-semibold shrink-0"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate leading-tight flex items-center gap-1">
                  <span className="truncate">{user.name}</span>
                  <Pencil className="h-2.5 w-2.5 text-slate-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </p>
                <p className="text-[11px] text-slate-500 truncate">@{user.username}</p>
              </div>
            </button>
            <button
              onClick={handleLogout}
              title="Keluar"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen pb-20 lg:pb-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h2>
            <span className="text-slate-300">/</span>
            <span className="text-xs text-slate-500">Pencatatan Manual</span>
          </div>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                onClick={handleInstallPwa}
                className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-medium text-xs px-2.5 py-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Install
              </button>
            )}
            <button
              onClick={loadAllData}
              title="Segarkan data"
              className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-blue-700" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={openProfileModal}
              title="Edit profil"
              className="lg:hidden h-8 w-8 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name.slice(0, 2).toUpperCase()}
            </button>
            <button
              onClick={handleLogout}
              title="Keluar"
              className="lg:hidden h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-slate-600 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6">
          {activeTab === "dashboard" && (
            <DashboardView
              accounts={accounts}
              transactions={transactions}
              analytics={analytics}
              onAddTransaction={(t) => {
                setEditingTx(null);
                setTxDefaultType(t || "EXPENSE");
                setTxModalOpen(true);
              }}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "accounts" && (
            <AccountsView
              accounts={accounts}
              currentUser={user}
              onAddAccount={() => {
                setEditingAccount(null);
                setAccModalOpen(true);
              }}
              onEditAccount={(acc) => {
                setEditingAccount(acc);
                setAccModalOpen(true);
              }}
              onRefresh={loadAllData}
            />
          )}

          {activeTab === "transactions" && (
            <TransactionsView
              transactions={transactions}
              accounts={accounts}
              categories={categories}
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              onAddTransaction={() => {
                setEditingTx(null);
                setTxDefaultType("EXPENSE");
                setTxModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onManageCategories={() => setCatModalOpen(true)}
              onRefresh={loadAllData}
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsView
              accounts={accounts}
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
            />
          )}

          {activeTab === "reports" && (
            <ReportsView
              accounts={accounts}
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => {
          setEditingTx(null);
          setTxDefaultType("EXPENSE");
          setTxModalOpen(true);
        }}
        aria-label="Catat transaksi baru"
        className="lg:hidden fixed right-4 bottom-18 z-30 h-12 w-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white border border-blue-800 shadow-md flex items-center justify-center active:scale-95 transition"
      >
        <Plus className="h-5 w-5" />
      </button>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 py-1 grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg transition ${
                active ? "text-[#1D4ED8]" : "text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="text-[10px] font-medium mt-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        accounts={accounts}
        categories={categories}
        editingTx={editingTx}
        defaultType={txDefaultType}
        onSaved={loadAllData}
      />

      <AccountModal
        open={accModalOpen}
        onClose={() => {
          setAccModalOpen(false);
          setEditingAccount(null);
        }}
        editingAccount={editingAccount}
        onSaved={loadAllData}
      />

      <CategoryModal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        categories={categories}
        onUpdated={loadAllData}
      />

      {/* Profile Edit Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F4B]">Edit Profil</h3>
                <p className="text-[11px] text-slate-500">@{user.username}</p>
              </div>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {profileError && (
              <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {profileError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Nama Anda"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Warna Avatar
                </label>
                <div className="flex items-center gap-2">
                  {["#0B1F4B", "#1D4ED8", "#0284C7", "#0F766E", "#4C3494", "#EA580C"].map(
                    (c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setProfileColor(c)}
                        className={`h-6 w-6 rounded-md transition cursor-pointer ${
                          profileColor === c ? "ring-2 ring-offset-2 ring-[#1D4ED8]" : ""
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    )
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {profileSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
