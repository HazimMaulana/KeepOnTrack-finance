const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const monthYearFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
});
const shortMonthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "2-digit",
});

export function formatNumberInput(
  value: string | number,
  allowNegative = false
): string {
  const str = String(value ?? "");
  const isNegative = allowNegative && str.trim().startsWith("-");
  const digitsOnly = str.replace(/\D/g, "");
  if (!digitsOnly) return isNegative ? "-" : "";
  const cleaned = digitsOnly.replace(/^0+(?=\d)/, "");
  const formatted = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return isNegative ? `-${formatted}` : formatted;
}

export function parseFormattedNumber(value: string): number {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "-") return 0;
  const isNegative = trimmed.startsWith("-");
  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!digitsOnly) return 0;
  const num = Number(digitsOnly);
  return isNegative ? -num : num;
}

export function formatIDR(amount: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? "-" : "";
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)} M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} jt`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
    }
  }
  return currencyFormatter.format(amount);
}

export function formatDateID(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return dateFormatter.format(d);
}

export function formatMonthYearID(year: number, month: number): string {
  const d = new Date(year, month - 1, 1);
  return monthYearFormatter.format(d);
}

export function formatShortMonthID(year: number, month: number): string {
  const d = new Date(year, month - 1, 1);
  return shortMonthFormatter.format(d);
}

export function getMonthDateRange(year: number, month: number) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { start, end };
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const ACCOUNT_CATEGORY_LABELS: Record<string, string> = {
  CASH: "Tunai / Dompet",
  BANK: "Rekening Bank",
  EWALLET: "E-Wallet",
  SAVINGS: "Tabungan",
  INVESTMENT: "Investasi",
  JOINT_FUND: "Kas Bersama",
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  PERSONAL: "Pribadi",
  SHARED: "Bersama",
};
