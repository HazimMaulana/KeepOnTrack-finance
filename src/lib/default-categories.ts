import { prisma } from "./prisma";

export interface DefaultCategorySeed {
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // Pemasukan (Income)
  { name: "Gaji & Upah", type: "INCOME", icon: "briefcase", color: "#1d4ed8" },
  { name: "Bonus & THR", type: "INCOME", icon: "gift", color: "#0284c7" },
  { name: "Bisnis & Usaha", type: "INCOME", icon: "store", color: "#0369a1" },
  { name: "Freelance & Proyek", type: "INCOME", icon: "laptop", color: "#2563eb" },
  { name: "Investasi & Dividen", type: "INCOME", icon: "trending-up", color: "#0d9488" },
  { name: "Hadiah & Pemberian", type: "INCOME", icon: "sparkles", color: "#0ea5e9" },
  { name: "Pengembalian Dana", type: "INCOME", icon: "rotate-ccw", color: "#3b82f6" },
  { name: "Pemasukan Lainnya", type: "INCOME", icon: "plus-circle", color: "#64748b" },

  // Pengeluaran (Expense)
  { name: "Makanan & Minuman", type: "EXPENSE", icon: "utensils", color: "#2563eb" },
  { name: "Belanja Harian", type: "EXPENSE", icon: "shopping-cart", color: "#0284c7" },
  { name: "Transportasi & BBM", type: "EXPENSE", icon: "car", color: "#0369a1" },
  { name: "Tagihan & Utilitas", type: "EXPENSE", icon: "zap", color: "#1d4ed8" },
  { name: "Hunian & Sewa", type: "EXPENSE", icon: "home", color: "#1e40af" },
  { name: "Kesehatan & Obat", type: "EXPENSE", icon: "heart-pulse", color: "#0891b2" },
  { name: "Pendidikan & Kursus", type: "EXPENSE", icon: "graduation-cap", color: "#4f46e5" },
  { name: "Hiburan & Langganan", type: "EXPENSE", icon: "tv", color: "#7c3aed" },
  { name: "Belanja & Gaya Hidup", type: "EXPENSE", icon: "shopping-bag", color: "#0ea5e9" },
  { name: "Keluarga & Anak", type: "EXPENSE", icon: "users", color: "#3b82f6" },
  { name: "Donasi & Zakat", type: "EXPENSE", icon: "hand-heart", color: "#0d9488" },
  { name: "Cicilan & Pinjaman", type: "EXPENSE", icon: "credit-card", color: "#dc2626" },
  { name: "Tabungan & Investasi", type: "EXPENSE", icon: "piggy-bank", color: "#059669" },
  { name: "Perawatan Diri", type: "EXPENSE", icon: "smile", color: "#6366f1" },
  { name: "Perjalanan & Liburan", type: "EXPENSE", icon: "plane", color: "#0284c7" },
  { name: "Pengeluaran Lainnya", type: "EXPENSE", icon: "more-horizontal", color: "#64748b" },
];

let seededChecked = false;

export async function ensureDefaultCategories() {
  if (seededChecked) return;
  const count = await prisma.category.count({ where: { isDefault: true } });
  if (count === 0) {
    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
        isDefault: true,
        userId: null,
      })),
    });
  }
  seededChecked = true;
}
