"use client";

import { CategoryIcon } from "./CategoryIcon";

export interface ProviderPreset {
  id: string;
  name: string;
  shortLabel: string;
  group: "BANK" | "DIGITAL_BANK" | "EWALLET" | "OTHER";
  accountCategory: "BANK" | "EWALLET" | "CASH" | "SAVINGS" | "INVESTMENT" | "JOINT_FUND";
  color: string;
  accent?: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  // Bank Utama Indonesia
  { id: "bca", name: "BCA", shortLabel: "BCA", group: "BANK", accountCategory: "BANK", color: "#00529C", accent: "#0072CE" },
  { id: "mandiri", name: "Bank Mandiri", shortLabel: "MDR", group: "BANK", accountCategory: "BANK", color: "#003D79", accent: "#FFB700" },
  { id: "bri", name: "BRI", shortLabel: "BRI", group: "BANK", accountCategory: "BANK", color: "#00529B", accent: "#F37021" },
  { id: "bni", name: "BNI", shortLabel: "BNI", group: "BANK", accountCategory: "BANK", color: "#005E6A", accent: "#F15A22" },
  { id: "bsi", name: "BSI", shortLabel: "BSI", group: "BANK", accountCategory: "BANK", color: "#00A39D", accent: "#F8AD3C" },
  { id: "cimb", name: "CIMB Niaga", shortLabel: "CIMB", group: "BANK", accountCategory: "BANK", color: "#790008", accent: "#ED1C24" },
  { id: "permata", name: "PermataBank", shortLabel: "PMT", group: "BANK", accountCategory: "BANK", color: "#007A33", accent: "#8DC63F" },
  { id: "btn", name: "BTN", shortLabel: "BTN", group: "BANK", accountCategory: "BANK", color: "#005BAC", accent: "#FFD100" },
  { id: "danamon", name: "Danamon", shortLabel: "DMN", group: "BANK", accountCategory: "BANK", color: "#D95D00", accent: "#FFB81C" },

  // Bank Digital
  { id: "jago", name: "Bank Jago", shortLabel: "Jago", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#D97706", accent: "#FBBF24" },
  { id: "seabank", name: "SeaBank", shortLabel: "Sea", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#EA580C", accent: "#FB923C" },
  { id: "blu", name: "blu by BCA", shortLabel: "blu", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#00A8B5", accent: "#38BDF8" },
  { id: "jenius", name: "Jenius", shortLabel: "JNS", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#0284C7", accent: "#38BDF8" },
  { id: "allo", name: "Allo Bank", shortLabel: "Allo", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#5B21B6", accent: "#A855F7" },
  { id: "superbank", name: "Superbank", shortLabel: "SB", group: "DIGITAL_BANK", accountCategory: "BANK", color: "#0F766E", accent: "#2DD4BF" },

  // E-Wallet
  { id: "gopay", name: "GoPay", shortLabel: "GoPay", group: "EWALLET", accountCategory: "EWALLET", color: "#00AED6", accent: "#38BDF8" },
  { id: "ovo", name: "OVO", shortLabel: "OVO", group: "EWALLET", accountCategory: "EWALLET", color: "#4C3494", accent: "#7C3AED" },
  { id: "dana", name: "DANA", shortLabel: "DANA", group: "EWALLET", accountCategory: "EWALLET", color: "#118EEA", accent: "#38BDF8" },
  { id: "shopeepay", name: "ShopeePay", shortLabel: "SPay", group: "EWALLET", accountCategory: "EWALLET", color: "#EE4D2D", accent: "#FB923C" },
  { id: "linkaja", name: "LinkAja", shortLabel: "Link", group: "EWALLET", accountCategory: "EWALLET", color: "#DC2626", accent: "#F87171" },

  // Umum / Lainnya
  { id: "wallet", name: "Dompet Tunai", shortLabel: "Cash", group: "OTHER", accountCategory: "CASH", color: "#1D4ED8" },
  { id: "piggy-bank", name: "Tabungan", shortLabel: "Save", group: "OTHER", accountCategory: "SAVINGS", color: "#0284C7" },
  { id: "users", name: "Kas Bersama", shortLabel: "Kas", group: "OTHER", accountCategory: "JOINT_FUND", color: "#0B1F4B" },
  { id: "trending-up", name: "Investasi", shortLabel: "Inv", group: "OTHER", accountCategory: "INVESTMENT", color: "#0F766E" },
];

const PRESET_MAP = new Map(PROVIDER_PRESETS.map((p) => [p.id, p]));

export function getProviderPreset(iconId?: string | null): ProviderPreset | undefined {
  if (!iconId) return undefined;
  return PRESET_MAP.get(iconId);
}

export function ProviderLogo({
  icon,
  size = "md",
  onDark = false,
}: {
  icon?: string | null;
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-11 w-11 rounded-xl"
      : "h-9 w-9 rounded-xl";

  const id = (icon || "wallet").toLowerCase();

  // Custom recognizable SVG brand marks for Indonesian Banks & E-Wallets
  const renderBrandSvg = () => {
    switch (id) {
      case "bca":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00529C" />
            <circle cx="20" cy="12" r="3" fill="#FFFFFF" opacity="0.9" />
            <text
              x="20"
              y="28"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
              letterSpacing="-0.4"
            >
              BCA
            </text>
          </svg>
        );
      case "mandiri":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#003D79" />
            <path d="M6 15C13 10 27 10 34 14L31 18C25 15 15 15 9 19L6 15Z" fill="#FFB700" />
            <text
              x="20"
              y="30"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              mandiri
            </text>
          </svg>
        );
      case "bri":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00529B" />
            <rect x="6" y="6" width="28" height="28" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.45" />
            <text
              x="20"
              y="24.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              BRI
            </text>
          </svg>
        );
      case "bni":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#005E6A" />
            <rect x="0" y="30" width="40" height="10" fill="#F15A22" />
            <text
              x="20"
              y="22.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              BNI
            </text>
          </svg>
        );
      case "bsi":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00A39D" />
            <polygon points="30,8 32,12 36,12 33,14.5 34,18 30,16 26,18 27,14.5 24,12 28,12" fill="#F8AD3C" />
            <text
              x="18"
              y="27"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              BSI
            </text>
          </svg>
        );
      case "cimb":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#790008" />
            <path d="M10 12H24L20 17H10V12Z" fill="#ED1C24" />
            <text
              x="20"
              y="28.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              CIMB
            </text>
          </svg>
        );
      case "permata":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#007A33" />
            <polygon points="20,7 27,14 20,21 13,14" fill="#8DC63F" />
            <text
              x="20"
              y="32"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              Permata
            </text>
          </svg>
        );
      case "btn":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#005BAC" />
            <path d="M12 15L20 8L28 15H12Z" fill="#FFD100" />
            <text
              x="20"
              y="29"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              BTN
            </text>
          </svg>
        );
      case "danamon":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#D95D00" />
            <circle cx="20" cy="14" r="5" fill="#FFB81C" />
            <text
              x="20"
              y="31"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              Danamon
            </text>
          </svg>
        );
      case "jago":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#F59E0B" />
            <circle cx="29" cy="11" r="4" fill="#7C3AED" />
            <text
              x="19"
              y="27"
              textAnchor="middle"
              fill="#1E1B4B"
              fontSize="11"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              Jago
            </text>
          </svg>
        );
      case "seabank":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#EA580C" />
            <path d="M9 24C14 20 26 20 31 24" stroke="#FED7AA" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <text
              x="20"
              y="19"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              Sea
            </text>
            <text
              x="20"
              y="33"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              Bank
            </text>
          </svg>
        );
      case "blu":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00A8B5" />
            <text
              x="20"
              y="25"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="13.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              blu
            </text>
          </svg>
        );
      case "jenius":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00AEEF" />
            <text
              x="20"
              y="24.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              Jenius
            </text>
          </svg>
        );
      case "allo":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#5B21B6" />
            <text
              x="20"
              y="25"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              allo
            </text>
          </svg>
        );
      case "superbank":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#0F766E" />
            <text
              x="20"
              y="25"
              textAnchor="middle"
              fill="#CCFF00"
              fontSize="13"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              SB
            </text>
          </svg>
        );
      case "gopay":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#00AED6" />
            <rect x="8" y="10" width="24" height="14" rx="4" fill="#FFFFFF" />
            <circle cx="25" cy="17" r="2.6" fill="#00AED6" />
            <text
              x="20"
              y="34"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              gopay
            </text>
          </svg>
        );
      case "ovo":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#4C3494" />
            <text
              x="20"
              y="25"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.5"
            >
              OVO
            </text>
          </svg>
        );
      case "dana":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#118EEA" />
            <path d="M9 15C14 12 20 18 31 14V21C20 25 14 19 9 22V15Z" fill="#FFFFFF" />
            <text
              x="20"
              y="33.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              DANA
            </text>
          </svg>
        );
      case "shopeepay":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#EE4D2D" />
            <text
              x="20"
              y="22"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              SPay
            </text>
            <rect x="11" y="26" width="18" height="2.2" rx="1.1" fill="#FED7AA" />
          </svg>
        );
      case "linkaja":
        return (
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <rect width="40" height="40" rx="10" fill="#DC2626" />
            <text
              x="20"
              y="23.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              LinkAja
            </text>
          </svg>
        );
      default:
        return null;
    }
  };

  const brandSvg = renderBrandSvg();
  if (brandSvg) {
    return (
      <div
        className={`${dims} overflow-hidden shrink-0 shadow-xs ${
          onDark ? "ring-2 ring-white/25" : "border border-slate-200/60"
        }`}
      >
        {brandSvg}
      </div>
    );
  }

  return (
    <div
      className={`${dims} flex items-center justify-center shrink-0 ${
        onDark
          ? "bg-white/15 border border-white/20 text-white"
          : "bg-[#1D4ED8] text-white"
      }`}
    >
      <CategoryIcon name={icon || "wallet"} className="h-4 w-4" />
    </div>
  );
}
