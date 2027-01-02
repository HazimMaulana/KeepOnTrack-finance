"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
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
import type { BootstrapPayload } from "@/lib/bootstrap-data";
import { BrandLogo } from "./BrandLogo";
import { DashboardView } from "./DashboardView";
import { SwipeSheet } from "./SwipeSheet";
import { AppSkeleton } from "./AppSkeleton";

function TabFallback() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
    </div>
  );
}

const AuthScreen = dynamic(
  () => import("./AuthScreen").then((m) => m.AuthScreen),
  { loading: () => <AppSkeleton fullShell={true} /> }
);
const AccountsView = dynamic(
  () => import("./AccountsView").then((m) => m.AccountsView),
  { loading: () => <TabFallback /> }
);
const TransactionsView = dynamic(
  () => import("./TransactionsView").then((m) => m.TransactionsView),
  { loading: () => <TabFallback /> }
);
const AnalyticsView = dynamic(
  () => import("./AnalyticsView").then((m) => m.AnalyticsView),
  { loading: () => <TabFallback /> }
);
const ReportsView = dynamic(
  () => import("./ReportsView").then((m) => m.ReportsView),
  { loading: () => <TabFallback /> }
);
const TransactionModal = dynamic(
  () => import("./TransactionModal").then((m) => m.TransactionModal),
  { ssr: false }
);
const AccountModal = dynamic(
  () => import("./AccountModal").then((m) => m.AccountModal),
  { ssr: false }
);
const CategoryModal = dynamic(
  () => import("./CategoryModal").then((m) => m.CategoryModal),
  { ssr: false }
);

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

const CACHE_STORAGE_KEY = "keepontrack:cache:v1";

interface CachedAppState {
  user: UserInfo;
  data: BootstrapPayload;
}

function readLocalCache(): CachedAppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedAppState;
    if (parsed?.user?.id && parsed?.data?.month) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeLocalCache(state: CachedAppState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function clearLocalCache() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CACHE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function FinanceApp({
  initialUser = null,
  initialData = null,
}: {
  initialUser?: UserInfo | null;
  initialData?: BootstrapPayload | null;
} = {}) {
  const [user, setUser] = useState<UserInfo | null>(initialUser);
  const [authChecked, setAuthChecked] = useState(() => Boolean(initialUser));
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (initialData?.month) return initialData.month;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [accounts, setAccounts] = useState<AccountItem[]>(
    () => initialData?.accounts ?? []
  );
  const [categories, setCategories] = useState<CategoryItem[]>(
    () => initialData?.categories ?? []
  );
  const [transactions, setTransactions] = useState<TransactionItem[]>(
    () => initialData?.transactions ?? []
  );
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(
    () => initialData?.analytics ?? null
  );
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(() => Boolean(initialData));
  const [dataVersion, setDataVersion] = useState(0);
  const pendingLoad = useRef<AbortController | null>(null);
  const bootLoadedRef = useRef(false);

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
  const [holdingTab, setHoldingTab] = useState<NavTab | null>(null);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didHoldRefreshRef = useRef(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const loadAllData = useCallback(
    async (monthOverride?: string) => {
      const targetMonth = monthOverride ?? selectedMonth;
      pendingLoad.current?.abort();
      const controller = new AbortController();
      pendingLoad.current = controller;
      setRefreshing(true);
      try {
        const res = await fetch(`/api/bootstrap?month=${targetMonth}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (res.status === 401) {
          clearLocalCache();
          setUser(null);
          setInitialLoaded(false);
          setAccounts([]);
          setTransactions([]);
          setAnalytics(null);
          return;
        }
        if (!res.ok) return;

        const payload: BootstrapPayload & { user?: UserInfo } = await res.json();
        if (controller.signal.aborted) return;
        const resolvedUser = payload.user ?? user;
        if (payload.user) {
          setUser(payload.user);
        }
        setAccounts(payload.accounts || []);
        setCategories(payload.categories || []);
        setTransactions(payload.transactions || []);
        setAnalytics(payload.analytics || null);
        setDataVersion((v) => v + 1);
        setInitialLoaded(true);

        if (resolvedUser) {
          writeLocalCache({
            user: resolvedUser,
            data: {
              month: payload.month,
              accounts: payload.accounts || [],
              categories: payload.categories || [],
              transactions: payload.transactions || [],
              analytics: payload.analytics,
            },
          });
        }
      } catch {
        // Offline: keep cached data visible
      } finally {
        if (pendingLoad.current === controller) {
          pendingLoad.current = null;
          setRefreshing(false);
          setAuthChecked(true);
        }
      }
    },
    [selectedMonth, user]
  );

  // Instant hydration from localStorage on PWA launch, followed by background refresh
  useEffect(() => {
    if (bootLoadedRef.current) return;
    bootLoadedRef.current = true;

    const cached = readLocalCache();
    if (cached) {
      setUser(cached.user);
      setAccounts(cached.data.accounts || []);
      setCategories(cached.data.categories || []);
      setTransactions(cached.data.transactions || []);
      setAnalytics(cached.data.analytics || null);
      setInitialLoaded(true);
      setAuthChecked(true);
    }

    loadAllData(selectedMonth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch when user changes selectedMonth
  const prevMonthRef = useRef(selectedMonth);
  useEffect(() => {
    if (prevMonthRef.current === selectedMonth) return;
    prevMonthRef.current = selectedMonth;
    if (user) {
      loadAllData(selectedMonth);
    }
  }, [selectedMonth, user, loadAllData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    pendingLoad.current?.abort();
    clearLocalCache();
    setUser(null);
    setAuthChecked(true);
    setInitialLoaded(false);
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

  const triggerHoldRefresh = useCallback(async () => {
    didHoldRefreshRef.current = true;
    setHoldingTab(null);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(18);
    }
    setRefreshToast("Memperbarui data...");
    await loadAllData();
    setRefreshToast("Data berhasil diperbarui");
    setTimeout(() => setRefreshToast(null), 1600);
  }, [loadAllData]);

  function handleNavPointerDown(tab: NavTab) {
    didHoldRefreshRef.current = false;
    setHoldingTab(tab);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      triggerHoldRefresh();
    }, 520);
  }

  function handleNavPointerEnd() {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingTab(null);
  }

  function handleNavClick(tab: NavTab) {
    if (didHoldRefreshRef.current) {
      didHoldRefreshRef.current = false;
      return;
    }
    setActiveTab(tab);
  }

  if (!authChecked && !user) {
    return <AppSkeleton fullShell={true} />;
  }

  if (!user) {
    return (
      <AuthScreen
        onSuccess={(u) => {
          setUser(u);
          setAuthChecked(true);
          loadAllData(selectedMonth);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] swiss-grid flex flex-col lg:flex-row">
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
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen pb-28 lg:pb-10">
        {/* Hold-to-Refresh Floating Toast */}
        {refreshToast && (
          <div className="fixed top-16 left-1/2 z-50 animate-toast-in">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0B1F4B] text-white px-4 py-2 text-xs font-medium shadow-xl border border-white/10">
              <RefreshCw
                className={`h-3.5 w-3.5 text-sky-300 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>{refreshToast}</span>
            </div>
          </div>
        )}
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
              onClick={() => loadAllData()}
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
          {!initialLoaded ? (
            <AppSkeleton fullShell={false} />
          ) : (
          <div key={activeTab} className="animate-page-enter">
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
                initialAnalytics={analytics}
                dataVersion={dataVersion}
              />
            )}

            {activeTab === "reports" && (
              <ReportsView
                accounts={accounts}
                selectedMonth={selectedMonth}
                onMonthChange={setSelectedMonth}
                dataVersion={dataVersion}
              />
            )}
          </div>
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
        className="lg:hidden fixed right-4 bottom-24 z-30 h-14 w-14 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-lg shadow-blue-900/25 flex items-center justify-center active:scale-90 transition-transform"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Mobile Bottom Nav — Taller + Hold any button to Refresh */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] grid grid-cols-5 shadow-[0_-4px_20px_rgba(15,23,42,0.04)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const isHolding = holdingTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => handleNavPointerDown(item.id)}
              onPointerUp={handleNavPointerEnd}
              onPointerLeave={handleNavPointerEnd}
              onPointerCancel={handleNavPointerEnd}
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => handleNavClick(item.id)}
              title="Tahan untuk refresh data"
              className={`relative flex flex-col items-center justify-center min-h-[56px] rounded-xl transition-all select-none touch-manipulation ${
                active ? "text-[#1D4ED8]" : "text-slate-400"
              } ${isHolding ? "animate-hold-pulse bg-blue-50/90 text-[#1D4ED8]" : "active:scale-95"}`}
            >
              {active && (
                <span className="absolute top-0.5 h-1 w-6 rounded-full bg-[#1D4ED8] transition-all" />
              )}
              <div className="relative flex items-center justify-center">
                {isHolding ? (
                  <RefreshCw className="h-5 w-5 animate-spin text-[#1D4ED8]" />
                ) : (
                  <Icon
                    className={`h-5 w-5 transition-transform duration-200 ${
                      active ? "scale-110" : ""
                    }`}
                  />
                )}
              </div>
              <span
                className={`text-[11px] mt-1 leading-none ${
                  active ? "font-semibold" : "font-medium"
                }`}
              >
                {isHolding ? "Refresh..." : item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals — lazily mounted only when opened */}
      {txModalOpen && (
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
      )}

      {accModalOpen && (
        <AccountModal
          open={accModalOpen}
          onClose={() => {
            setAccModalOpen(false);
            setEditingAccount(null);
          }}
          editingAccount={editingAccount}
          onSaved={loadAllData}
        />
      )}

      {catModalOpen && (
        <CategoryModal
          open={catModalOpen}
          onClose={() => setCatModalOpen(false)}
          categories={categories}
          onUpdated={loadAllData}
        />
      )}

      {/* Profile Edit Modal */}
      <SwipeSheet
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        maxWidthClass="sm:max-w-sm"
      >
        <div className="p-5 pt-2">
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
      </SwipeSheet>
    </div>
  );
}
