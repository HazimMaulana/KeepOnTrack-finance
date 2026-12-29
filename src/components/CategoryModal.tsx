"use client";

import { useState } from "react";
import { X, Plus, Trash2, Loader2 } from "lucide-react";
import type { CategoryItem } from "@/types/finance";

const COLORS = [
  "#0B1F4B",
  "#1D4ED8",
  "#2563EB",
  "#0284C7",
  "#0F766E",
  "#4F46E5",
  "#BE123C",
  "#64748B",
];

export function CategoryModal({
  open,
  onClose,
  categories,
  onUpdated,
}: {
  open: boolean;
  onClose: () => void;
  categories: CategoryItem[];
  onUpdated: () => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [color, setColor] = useState("#1D4ED8");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const customCats = categories.filter((c) => !c.isDefault);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, icon: "tag", color }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah kategori");
        return;
      }
      setName("");
      onUpdated();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    onUpdated();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-xl sm:rounded-xl border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0B1F4B]">Kelola Kategori</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={handleCreate}
            className="space-y-3 bg-[#f8fafc] border border-slate-200 rounded-lg p-3.5"
          >
            <h4 className="text-xs font-semibold text-slate-900">
              Tambah Kategori Kustom
            </h4>
            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-md">
                {error}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama kategori..."
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#1D4ED8]"
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "EXPENSE" | "INCOME")}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1D4ED8]"
              >
                <option value="EXPENSE">Pengeluaran</option>
                <option value="INCOME">Pemasukan</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-5 w-5 rounded cursor-pointer ${
                      color === c ? "ring-2 ring-offset-1 ring-[#1D4ED8]" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Tambah
              </button>
            </div>
          </form>

          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-2">
              Kategori Kustom ({customCats.length})
            </h4>
            {customCats.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada kategori kustom. 24 kategori bawaan sudah siap digunakan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {customCats.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-xs font-medium text-slate-800">
                        {cat.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        ({cat.type === "INCOME" ? "Masuk" : "Keluar"})
                      </span>
                    </div>
                    <button
                      onClick={() => handleDelete(cat.id)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
