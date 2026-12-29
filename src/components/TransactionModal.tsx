"use client";

import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import type { AccountItem, CategoryItem, TransactionItem } from "@/types/finance";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  accounts: AccountItem[];
  categories: CategoryItem[];
  editingTx?: TransactionItem | null;
  defaultType?: "INCOME" | "EXPENSE" | "TRANSFER";
  onSaved: () => void;
}

export function TransactionModal({
  open,
  onClose,
  accounts,
  categories,
  editingTx,
  defaultType = "EXPENSE",
  onSaved,
}: TransactionModalProps) {
  const editableAccounts = accounts.filter((a) => a.canEdit);

  const [type, setType] = useState<"INCOME" | "EXPENSE" | "TRANSFER">(defaultType);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [accountId, setAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingTx) {
      setType(editingTx.type as "INCOME" | "EXPENSE" | "TRANSFER");
      setAmount(String(editingTx.amount));
      setDate(new Date(editingTx.date).toISOString().slice(0, 10));
      setAccountId(editingTx.accountId);
      setToAccountId(editingTx.toAccountId || "");
      setCategoryId(editingTx.categoryId || "");
      setDescription(editingTx.description);
      setNotes(editingTx.notes || "");
    } else {
      setType(defaultType);
      setAmount("");
      setDate(new Date().toISOString().slice(0, 10));
      setAccountId(editableAccounts[0]?.id || "");
      setToAccountId(editableAccounts[1]?.id || "");
      setCategoryId("");
      setDescription("");
      setNotes("");
    }
  }, [open, editingTx, defaultType, accounts.length]);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (type !== "TRANSFER" && filteredCategories.length > 0) {
      const stillValid = filteredCategories.some((c) => c.id === categoryId);
      if (!stillValid) {
        setCategoryId(filteredCategories[0].id);
      }
    }
  }, [type, categories, categoryId]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const numAmount = Number(amount.replace(/[^\d.]/g, ""));
    if (!numAmount || numAmount <= 0) {
      setError("Masukkan nominal yang valid");
      return;
    }

    setSaving(true);
    try {
      const url = editingTx
        ? `/api/transactions/${editingTx.id}`
        : "/api/transactions";
      const method = editingTx ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: numAmount,
          date: `${date}T12:00:00.000Z`,
          accountId,
          toAccountId: type === "TRANSFER" ? toAccountId : null,
          categoryId: type === "TRANSFER" ? null : categoryId || null,
          description,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan transaksi");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white rounded-t-xl sm:rounded-xl border border-slate-200 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between z-10">
          <h3 className="text-sm font-semibold text-[#0B1F4B]">
            {editingTx ? "Edit Transaksi" : "Catat Transaksi Baru"}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Segmented Type Control */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(
              [
                ["EXPENSE", "Pengeluaran"],
                ["INCOME", "Pemasukan"],
                ["TRANSFER", "Transfer"],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  type === t
                    ? "bg-white text-[#0B1F4B] shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nominal (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs font-semibold">
                Rp
              </span>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-lg font-semibold text-[#0B1F4B] font-mono-num outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {type === "TRANSFER" ? "Dari Rekening" : "Rekening"}
              </label>
              <select
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
              >
                {editableAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.type === "SHARED" ? "Bersama" : "Pribadi"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {type === "TRANSFER" && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Ke Rekening Tujuan
              </label>
              <select
                required
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
              >
                <option value="">-- Pilih Rekening Tujuan --</option>
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.type === "SHARED" ? "Bersama" : "Pribadi"})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {type !== "TRANSFER" && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Deskripsi
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === "INCOME"
                  ? "Gaji bulanan, proyek freelance"
                  : type === "TRANSFER"
                  ? "Setoran ke Kas Keluarga"
                  : "Makan siang, belanja harian"
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detail nota atau keterangan lainnya..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1D4ED8] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || editableAccounts.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingTx ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
