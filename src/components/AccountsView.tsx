"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Users,
  User,
  Copy,
  Check,
  UserPlus,
  Pencil,
  Trash2,
  KeyRound,
  Loader2,
  X,
  Wallet,
  ArrowUpRight,
} from "lucide-react";
import type { AccountItem, UserInfo } from "@/types/finance";
import { ACCOUNT_CATEGORY_LABELS, formatIDR } from "@/lib/format";
import { ProviderLogo } from "./ProviderLogos";

interface AccountsViewProps {
  accounts: AccountItem[];
  currentUser: UserInfo;
  onAddAccount: () => void;
  onEditAccount: (acc: AccountItem) => void;
  onRefresh: () => void;
}

export function AccountsView({
  accounts,
  currentUser,
  onAddAccount,
  onEditAccount,
  onRefresh,
}: AccountsViewProps) {
  const [filterType, setFilterType] = useState<"ALL" | "PERSONAL" | "SHARED">("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  const [memberModalAcc, setMemberModalAcc] = useState<AccountItem | null>(null);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");

  const personalAccounts = useMemo(
    () => accounts.filter((a) => a.type === "PERSONAL"),
    [accounts]
  );
  const sharedAccounts = useMemo(
    () => accounts.filter((a) => a.type === "SHARED"),
    [accounts]
  );

  const totalBalance = useMemo(
    () => accounts.reduce((s, a) => s + a.currentBalance, 0),
    [accounts]
  );
  const personalTotal = useMemo(
    () => personalAccounts.reduce((s, a) => s + a.currentBalance, 0),
    [personalAccounts]
  );
  const sharedTotal = useMemo(
    () => sharedAccounts.reduce((s, a) => s + a.currentBalance, 0),
    [sharedAccounts]
  );

  const positiveTotal = useMemo(
    () => accounts.reduce((s, a) => s + Math.max(a.currentBalance, 0), 0),
    [accounts]
  );

  function copyCode(id: string, code: string) {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleDelete(acc: AccountItem) {
    if (
      !confirm(
        `Hapus rekening "${acc.name}"? Semua transaksi di rekening ini juga akan terhapus.`
      )
    )
      return;
    await fetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
    onRefresh();
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError("");
    setJoinLoading(true);
    try {
      const res = await fetch("/api/accounts/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJoinError(data.error || "Gagal bergabung");
        return;
      }
      setInviteCodeInput("");
      setJoinOpen(false);
      onRefresh();
    } finally {
      setJoinLoading(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!memberModalAcc) return;
    setInviteMsg("");
    setInviteLoading(true);
    try {
      const res = await fetch(`/api/accounts/${memberModalAcc.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: inviteUsername, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInviteMsg(data.error || "Gagal mengundang anggota");
        return;
      }
      setInviteUsername("");
      setInviteMsg("Anggota berhasil ditambahkan.");
      onRefresh();
      setMemberModalAcc(null);
    } finally {
      setInviteLoading(false);
    }
  }

  async function handleRemoveMember(accountId: string, userId: string) {
    await fetch(`/api/accounts/${accountId}/members?userId=${userId}`, {
      method: "DELETE",
    });
    onRefresh();
    setMemberModalAcc(null);
  }

  function renderAccountCard(acc: AccountItem) {
    const sharePct =
      positiveTotal > 0
        ? Math.round((Math.max(acc.currentBalance, 0) / positiveTotal) * 100)
        : 0;
    const isShared = acc.type === "SHARED";

    return (
      <div
        key={acc.id}
        className="group bg-white border border-slate-200 hover:border-blue-300 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/5 flex flex-col justify-between"
      >
        {/* Top Visual Card Header */}
        <div
          className="relative overflow-hidden px-5 py-4 text-white"
          style={{
            background: `linear-gradient(135deg, #0B1F4B 0%, ${acc.color} 100%)`,
          }}
        >
          {/* Subtle diagonal track sheen */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 120"
            className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-[0.12]"
            fill="none"
          >
            <path d="M120 0H155L85 120H50L120 0Z" fill="#FFFFFF" />
            <path d="M175 0H210L140 120H105L175 0Z" fill="#93C5FD" />
          </svg>

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <ProviderLogo icon={acc.icon} size="md" onDark={true} />
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-white truncate">{acc.name}</h4>
                <p className="text-[11px] text-blue-100/90">
                  {ACCOUNT_CATEGORY_LABELS[acc.category] || acc.category}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-white shrink-0">
              {isShared ? (
                <>
                  <Users className="h-3 w-3 text-sky-200" /> Bersama
                </>
              ) : (
                <>
                  <User className="h-3 w-3 text-blue-200" /> Pribadi
                </>
              )}
            </span>
          </div>

          <div className="relative z-10 mt-5 flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.06em] text-blue-200 font-medium">
                Saldo Aktif
              </p>
              <p className="text-2xl font-semibold tracking-[-0.02em] font-mono-num mt-0.5">
                {formatIDR(acc.currentBalance)}
              </p>
            </div>

            {acc.isOwner && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onEditAccount(acc)}
                  title="Edit rekening"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(acc)}
                  title="Hapus rekening"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500/80 text-white transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {acc.description && (
              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                {acc.description}
              </p>
            )}

            {/* Proportion Bar + Meta */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Porsi dari total saldo
                </span>
                <span className="font-semibold text-[#0B1F4B] font-mono-num">
                  {sharePct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(sharePct, 2)}%`,
                    backgroundColor: acc.color,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5 font-mono-num">
                <span>Saldo awal: {formatIDR(acc.initialBalance)}</span>
                <span>{acc._count?.transactions ?? 0} transaksi</span>
              </div>
            </div>
          </div>

          {/* Shared Members Footer */}
          {isShared && (
            <div className="rounded-xl bg-[#f8fafc] border border-slate-200/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    {acc.members.slice(0, 4).map((m) => (
                      <span
                        key={m.id}
                        title={`${m.user.name} (${m.role})`}
                        className="h-6 w-6 rounded-full ring-2 ring-white flex items-center justify-center text-[9px] font-semibold text-white"
                        style={{ backgroundColor: m.user.avatarColor }}
                      >
                        {m.user.name.slice(0, 2).toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700">
                    {acc.members.length || 1} Anggota
                  </span>
                </div>

                {acc.isOwner && (
                  <button
                    onClick={() => {
                      setMemberModalAcc(acc);
                      setInviteMsg("");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <UserPlus className="h-3 w-3" /> Kelola
                  </button>
                )}
              </div>

              {acc.inviteCode && (
                <div className="flex items-center justify-between bg-white rounded-lg border border-slate-200 px-2.5 py-1.5">
                  <span className="text-[11px] text-slate-500">
                    Kode:{" "}
                    <strong className="font-mono text-[#0B1F4B] tracking-wider">
                      {acc.inviteCode}
                    </strong>
                  </span>
                  <button
                    onClick={() => copyCode(acc.id, acc.inviteCode!)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    {copiedId === acc.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Salin
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0B1F4B]">
            Rekening Pribadi &amp; Bersama
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola seluruh dompet pencatatan manual dan kolaborasi rekening bersama.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setJoinOpen(true);
              setJoinError("");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40 text-slate-800 font-semibold text-xs px-3.5 py-2.5 transition cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#1D4ED8]" />
            Gabung via Kode
          </button>
          <button
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-xs px-4 py-2.5 shadow-sm transition active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Rekening
          </button>
        </div>
      </div>

      {/* Interactive Filter Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setFilterType("ALL")}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            filterType === "ALL"
              ? "bg-[#0B1F4B] text-white border-[#0B1F4B] shadow-md shadow-blue-950/15"
              : "bg-white text-slate-900 border-slate-200 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-medium ${
                filterType === "ALL" ? "text-blue-200" : "text-slate-500"
              }`}
            >
              Semua Rekening ({accounts.length})
            </span>
            <Wallet
              className={`h-4 w-4 ${
                filterType === "ALL" ? "text-sky-300" : "text-[#1D4ED8]"
              }`}
            />
          </div>
          <p className="text-xl font-semibold font-mono-num mt-2">
            {formatIDR(totalBalance)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilterType("PERSONAL")}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            filterType === "PERSONAL"
              ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-md shadow-blue-900/15"
              : "bg-white text-slate-900 border-slate-200 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-medium ${
                filterType === "PERSONAL" ? "text-blue-100" : "text-slate-500"
              }`}
            >
              Rekening Pribadi ({personalAccounts.length})
            </span>
            <User
              className={`h-4 w-4 ${
                filterType === "PERSONAL" ? "text-white" : "text-[#1D4ED8]"
              }`}
            />
          </div>
          <p className="text-xl font-semibold font-mono-num mt-2">
            {formatIDR(personalTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilterType("SHARED")}
          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
            filterType === "SHARED"
              ? "bg-[#0284C7] text-white border-[#0284C7] shadow-md shadow-sky-900/15"
              : "bg-white text-slate-900 border-slate-200 hover:border-blue-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-medium ${
                filterType === "SHARED" ? "text-sky-100" : "text-slate-500"
              }`}
            >
              Rekening Bersama ({sharedAccounts.length})
            </span>
            <Users
              className={`h-4 w-4 ${
                filterType === "SHARED" ? "text-white" : "text-[#0284C7]"
              }`}
            />
          </div>
          <p className="text-xl font-semibold font-mono-num mt-2">
            {formatIDR(sharedTotal)}
          </p>
        </button>
      </div>

      {/* Personal Section */}
      {(filterType === "ALL" || filterType === "PERSONAL") && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Rekening Pribadi ({personalAccounts.length})
            </h3>
          </div>
          {personalAccounts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              Belum ada rekening pribadi.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {personalAccounts.map(renderAccountCard)}
            </div>
          )}
        </section>
      )}

      {/* Shared Section */}
      {(filterType === "ALL" || filterType === "SHARED") && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#0284C7]" />
              Rekening Bersama ({sharedAccounts.length})
            </h3>
          </div>
          {sharedAccounts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              Belum ada rekening bersama. Buat baru atau gabung dengan kode undangan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sharedAccounts.map(renderAccountCard)}
            </div>
          )}
        </section>
      )}

      {/* Join Shared Modal */}
      {joinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#0B1F4B]">
                Gabung Rekening Bersama
              </h3>
              <button
                onClick={() => setJoinOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Masukkan 8 karakter kode undangan dari pemilik rekening bersama.
            </p>
            {joinError && (
              <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {joinError}
              </div>
            )}
            <form onSubmit={handleJoin} className="space-y-3">
              <input
                type="text"
                required
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                placeholder="AB12CD34"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-base font-semibold tracking-widest uppercase outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-700/15"
              />
              <button
                type="submit"
                disabled={joinLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold py-2.5 text-xs cursor-pointer"
              >
                {joinLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                )}
                Gabung Sekarang
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Manage Members Modal */}
      {memberModalAcc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F4B]">Kelola Anggota</h3>
                <p className="text-xs text-slate-500">{memberModalAcc.name}</p>
              </div>
              <button
                onClick={() => setMemberModalAcc(null)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inviteMsg && (
              <div className="mb-3 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
                {inviteMsg}
              </div>
            )}

            <form onSubmit={handleInviteMember} className="space-y-2.5 mb-5">
              <label className="block text-xs font-medium text-slate-700">
                Undang via username terdaftar
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={inviteUsername}
                  onChange={(e) => setInviteUsername(e.target.value)}
                  placeholder="username pasangan/anggota"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as "EDITOR" | "VIEWER")}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium"
                >
                  <option value="EDITOR">Editor</option>
                  <option value="VIEWER">Lihat Saja</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={inviteLoading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold py-2.5 text-xs cursor-pointer"
              >
                {inviteLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" />
                )}
                Tambahkan Anggota
              </button>
            </form>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-slate-400">
                Anggota Saat Ini
              </p>
              {memberModalAcc.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-7 w-7 rounded-full text-white text-[10px] font-semibold flex items-center justify-center"
                      style={{ backgroundColor: m.user.avatarColor }}
                    >
                      {m.user.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{m.user.name}</p>
                      <p className="text-[11px] text-slate-400">
                        @{m.user.username} • {m.role}
                      </p>
                    </div>
                  </div>
                  {m.userId !== currentUser.id && m.role !== "OWNER" && (
                    <button
                      onClick={() => handleRemoveMember(memberModalAcc.id, m.userId)}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
