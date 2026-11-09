import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "SplitStream : Platform Monetisasi Streamer & Galang Dana Amal Terverifikasi",
  description:
    "Platform SaaS Dual-Ledger untuk memisahkan Tip Pribadi Streamer dan Escrow Donasi Amal dengan Xendit Split Payment dan OBS Overlay Real-Time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="surface-card rounded-none border-x-0 border-b-0 mt-12 py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-muted-accessible">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                [LOGO] SplitStream SaaS (MVP v1.0)
              </p>
              <p>
                Arsitektur Dual-Ledger PostgreSQL, XenPlatform Split Rule, dan
                OBS Browser Source. Status antarmuka: Draft without direction
                (ENERGY 1 / RHYTHM 1 / MOTION 1).
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/"
                className="min-h-[44px] inline-flex items-center px-2 underline font-medium text-[var(--text-primary)]"
              >
                Halaman Checkout
              </a>
              <a
                href="/dashboard"
                className="min-h-[44px] inline-flex items-center px-2 underline font-medium text-[var(--text-primary)]"
              >
                Dasbor & Buku Besar
              </a>
              <a
                href="/transparency/windah_gaming"
                className="min-h-[44px] inline-flex items-center px-2 underline font-medium text-[var(--text-primary)]"
              >
                Transparansi Publik
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
