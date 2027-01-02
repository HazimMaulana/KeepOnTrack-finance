"use client";

import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import type { AccountItem } from "@/types/finance";
import {
  ACCOUNT_CATEGORY_LABELS,
  formatNumberInput,
  parseFormattedNumber,
} from "@/lib/format";
import {
  PROVIDER_PRESETS,
  ProviderLogo,
  type ProviderPreset,
} from "./ProviderLogos";
import { SwipeSheet } from "./SwipeSheet";

const COLOR_OPTIONS = [
  "#0B1F4B",
  "#1D4ED8",
  "#00529C",
  "#0284C7",
  "#0F766E",
  "#4C3494",
  "#EA580C",
  "#D97706",
];

type ProviderGroupTab = "BANK" | "DIGITAL_BANK" | "EWALLET" | "OTHER";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editingAccount?: AccountItem | null;
  onSaved: () => void;
}

export function AccountModal({
  open,
  onClose,
  editingAccount,
  onSaved,
}: AccountModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"PERSONAL" | "SHARED">("PERSONAL");
  const [category, setCategory] = useState("BANK");
  const [initialBalance, setInitialBalance] = useState("0");
  const [color, setColor] = useState("#00529C");
  const [icon, setIcon] = useState("bca");
  const [description, setDescription] = useState("");
  const [providerTab, setProviderTab] = useState<ProviderGroupTab>("BANK");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type as "PERSONAL" | "SHARED");
      setCategory(editingAccount.category);
      setInitialBalance(
        formatNumberInput(Math.round(editingAccount.initialBalance), true)
      );
      setColor(editingAccount.color);
      setIcon(editingAccount.icon || "wallet");
      setDescription(editingAccount.description || "");
      const found = PROVIDER_PRESETS.find((p) => p.id === editingAccount.icon);
      setProviderTab(found?.group || "BANK");
    } else {
      setName("");
      setType("PERSONAL");
      setCategory("BANK");
      setInitialBalance("0");
      setColor("#00529C");
      setIcon("bca");
      setDescription("");
      setProviderTab("BANK");
    }
  }, [open, editingAccount]);

  if (!open) return null;

  function handleSelectProvider(preset: ProviderPreset) {
    setIcon(preset.id);
    setColor(preset.color);
    setCategory(preset.accountCategory);
    // Auto-fill account name if empty or still matches another preset name
    const isEmptyOrPreset =
      !name.trim() || PROVIDER_PRESETS.some((p) => p.name === name.trim());
    if (isEmptyOrPreset) {
      setName(preset.name);
    }
  }

  const visiblePresets = PROVIDER_PRESETS.filter((p) => p.group === providerTab);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = editingAccount
        ? `/api/accounts/${editingAccount.id}`
        : "/api/accounts";
      const method = editingAccount ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          category,
          initialBalance: parseFormattedNumber(initialBalance),
          color,
          icon,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan rekening");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Koneksi gagal");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SwipeSheet open={open} onClose={onClose} maxWidthClass="sm:max-w-lg">
      <div className="bg-white px-5 pb-3 pt-1 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ProviderLogo icon={icon} size="sm" />
          <div>
            <h3 className="text-sm font-semibold text-[#0B1F4B]">
              {editingAccount ? "Edit Rekening" : "Tambah Rekening Baru"}
            </h3>
            <p className="text-[11px] text-slate-500">
              Pilih bank, bank digital, e-wallet, atau dompet tunai
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {/* Personal vs Shared */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("PERSONAL")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                type === "PERSONAL"
                  ? "border-[#1D4ED8] bg-blue-50/60 text-[#0B1F4B]"
                  : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <p className="text-xs font-semibold">Rekening Pribadi</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Hanya untuk Anda</p>
            </button>
            <button
              type="button"
              onClick={() => setType("SHARED")}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                type === "SHARED"
                  ? "border-[#1D4ED8] bg-blue-50/60 text-[#0B1F4B]"
                  : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <p className="text-xs font-semibold">Rekening Bersama</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Bisa undang anggota</p>
            </button>
          </div>

          {/* Bank / E-Wallet Logo Picker */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-700">
              Pilih Logo Bank / E-Wallet
            </label>

            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl text-[11px] font-medium">
              {(
                [
                  ["BANK", "Bank"],
                  ["DIGITAL_BANK", "Digital"],
                  ["EWALLET", "E-Wallet"],
                  ["OTHER", "Lainnya"],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setProviderTab(tab)}
                  className={`py-1.5 rounded-lg transition cursor-pointer ${
                    providerTab === tab
                      ? "bg-white text-[#0B1F4B] font-semibold shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {visiblePresets.map((preset) => {
                const selected = icon === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectProvider(preset)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition cursor-pointer ${
                      selected
                        ? "border-[#1D4ED8] bg-blue-50/70 ring-2 ring-[#1D4ED8]/15"
                        : "border-slate-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <ProviderLogo icon={preset.id} size="sm" />
                    <span className="text-[11px] font-medium text-slate-700 truncate w-full text-center">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Rekening
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: BCA Utama, GoPay Harian, Kas Keluarga"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#1D4ED8]"
              >
                {Object.entries(ACCOUNT_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Saldo Awal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={initialBalance}
                onChange={(e) =>
                  setInitialBalance(formatNumberInput(e.target.value, true))
                }
                placeholder="0"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold font-mono-num outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Warna Kartu
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-md transition cursor-pointer ${
                    color === c ? "ring-2 ring-offset-2 ring-[#1D4ED8]" : ""
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Keterangan (Opsional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Rekening gaji, dompet jajan harian"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingAccount ? "Simpan Perubahan" : "Buat Rekening"}
            </button>
          </div>
        </form>
    </SwipeSheet>
  );
}
