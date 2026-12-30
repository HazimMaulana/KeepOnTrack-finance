"use client";

import { useState } from "react";
import { ArrowRight, Loader2, Check, Eye, EyeOff } from "lucide-react";
import type { UserInfo } from "@/types/finance";
import { BrandLogo, BrandMark } from "./BrandLogo";

export function AuthScreen({ onSuccess }: { onSuccess: (user: UserInfo) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses autentikasi");
        return;
      }
      onSuccess(data.user);
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      {/* Left Editorial Column */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#f8fafc] swiss-grid border-r border-slate-200 p-12 xl:p-16 flex-col justify-between">
        <div>
          <BrandLogo />
        </div>

        <div className="max-w-md space-y-6">
          <BrandMark className="h-12 w-12" />

          <h1 className="text-[32px] font-semibold tracking-[-0.03em] leading-[1.15] text-[#0B1F4B]">
            Buku kas pribadi &amp; bersama dalam satu kendali penuh.
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pencatatan keuangan manual yang terstruktur tanpa terhubung ke akun bank.
            Dirancang untuk kejelasan arus kas bulanan, kolaborasi rekening bersama, dan
            ekspor laporan Excel yang rapi.
          </p>

          <div className="pt-4 border-t border-slate-200 space-y-2.5 text-xs text-slate-600">
            {[
              "Rekening pribadi & bersama dengan kode undangan",
              "Logo bank & e-wallet Indonesia lengkap",
              "Grafik analisis arus kas & komposisi kategori",
              "Laporan bulanan & unduh Excel (.xlsx)",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5">
                <span className="h-4 w-4 rounded-full bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-200 pt-5">
          <span>KeepOnTrack Finance</span>
          <span className="font-mono">PWA • Pencatatan Manual</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-white">
        <div className="w-full max-w-[380px]">
          <div className="lg:hidden mb-8">
            <BrandLogo />
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900">
              {mode === "login" ? "Masuk ke akun" : "Buat akun baru"}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "login"
                ? "Masukkan username dan kata sandi Anda."
                : "Daftar cukup dengan username dan kata sandi."}
            </p>
          </div>

          {/* Minimal Tab Switch */}
          <div className="grid grid-cols-2 border-b border-slate-200 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`pb-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                mode === "login"
                  ? "border-blue-700 text-blue-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`pb-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                mode === "register"
                  ? "border-blue-700 text-blue-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Daftar
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold py-2.5 text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === "login" ? "Masuk" : "Buat Akun"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-6">
            Pencatatan manual pribadi &amp; bersama. Tidak terhubung ke akun bank.
          </p>
        </div>
      </div>
    </div>
  );
}
