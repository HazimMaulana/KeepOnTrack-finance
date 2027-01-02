import type { Metadata, Viewport } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KeepOnTrack Finance — Pencatatan Keuangan Pribadi & Bersama",
  description:
    "Aplikasi PWA pencatatan keuangan manual untuk rekening pribadi dan bersama, dilengkapi analisis grafik dan laporan bulanan Excel.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KeepOnTrack",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8fafc",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${dmSans.variable} ${outfit.variable}`}
      style={{ backgroundColor: "#f8fafc", colorScheme: "light" }}
    >
      <body
        className="min-h-screen bg-[#f8fafc] swiss-grid text-slate-900 antialiased"
        style={{ backgroundColor: "#f8fafc" }}
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
