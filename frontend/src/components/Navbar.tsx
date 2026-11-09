"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Checkout & Split Donasi" },
  { href: "/dashboard", label: "Dasbor & Buku Besar" },
  { href: "/transparency/windah_gaming", label: "Transparansi Publik" },
  {
    href: "/overlay/990e8400-e29b-41d4-a716-446655440000?widgets=alert,milestone,leaderboard",
    label: "OBS Overlay Live",
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("splitstream_theme");
    if (saved === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
      window.localStorage.setItem("splitstream_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      window.localStorage.setItem("splitstream_theme", "light");
    }
  };

  return (
    <header className="surface-card rounded-none border-x-0 border-t-0 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between py-3 gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center font-bold tracking-tight text-lg px-2 rounded"
            >
              [LOGO] SplitStream
            </Link>
            <span
              className="hidden xl:inline-block text-xs px-2.5 py-1 surface-muted font-medium"
              title="Status arahan desain sesuai aturan R-37"
            >
              Draft without direction : ENERGY 1 / RHYTHM 1 / MOTION 1
            </span>
          </div>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href.split("?")[0]);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] inline-flex items-center px-3 py-2 rounded text-sm font-semibold border ${
                    isActive
                      ? "btn-primary"
                      : "border-transparent hover:underline"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-secondary text-sm inline-flex items-center justify-center min-w-[44px] min-h-[44px]"
              aria-label={
                darkMode ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"
              }
            >
              {darkMode ? "Mode Terang" : "Mode Gelap"}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden btn-secondary text-sm inline-flex items-center justify-center min-w-[44px] min-h-[44px]"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-panel"
            >
              {mobileMenuOpen ? "Tutup Menu" : "Menu"}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-panel"
            aria-label="Navigasi Seluler"
            className="md:hidden pb-4 pt-2 border-t border-[var(--border-strong)] flex flex-col gap-2"
          >
            <div className="text-xs px-2 py-1 surface-muted font-medium">
              Draft without direction : ENERGY 1 / RHYTHM 1 / MOTION 1
            </div>
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href.split("?")[0]);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] flex items-center px-3 py-2 rounded text-sm font-semibold ${
                    isActive ? "btn-primary" : "btn-secondary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
