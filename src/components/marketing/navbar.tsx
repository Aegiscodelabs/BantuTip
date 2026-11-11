'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils/cn';
import { springs, reducedMotionTransition, useMotionSafe } from '@/lib/motion';

interface NavLinkItem {
  href: string;
  label: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { href: '/', label: 'Beranda' },
  { href: '/charity', label: 'BantuCharity' },
  { href: '/streamer', label: 'BantuStreamer' },
  { href: '/overlay/demo/customize', label: 'Studio OBS' },
];

export function Navbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const { shouldReduce } = useMotionSafe();

  // Close mobile drawer on Escape key (antislop R-26, antislop-human)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  // Auto-close drawer on navigation change
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const activeTransition = shouldReduce ? reducedMotionTransition : springs.snappy;
  const drawerTransition = shouldReduce ? reducedMotionTransition : springs.gentle;

  return (
    <header className="sticky top-0 z-50 w-full pt-2.5 sm:pt-3.5 px-3 sm:px-6 pointer-events-none transition-all">
      <div className="max-w-5xl mx-auto rounded-full bg-white/85 backdrop-blur-xl border border-stone-200/90 shadow-[0_4px_24px_rgba(23,33,29,0.06)] px-3.5 sm:px-5 h-14 flex items-center justify-between pointer-events-auto">
        {/* Brand Anchor */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-full group select-none pl-1"
          aria-label="Bantutip Beranda"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground font-extrabold text-sm shadow-xs group-hover:bg-primary-hover transition-colors">
            B
          </span>
          <span className="tracking-tight text-foreground font-bold text-base">Bantutip</span>
        </Link>

        {/* Desktop Navigation with Sliding Indicator Pill */}
        <nav
          className="hidden md:flex items-center gap-1 p-1 rounded-full bg-stone-100/70 border border-stone-200/60"
          aria-label="Navigasi Utama"
        >
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'relative px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none min-h-[34px] flex items-center',
                  isActive
                    ? 'text-primary'
                    : 'text-stone-600 hover:text-stone-900'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    className="absolute inset-0 rounded-full bg-white border border-stone-200/90 shadow-2xs z-0"
                    transition={activeTransition}
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Action Button */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/overlay/demo/customize"
            className="inline-flex items-center justify-center min-h-[38px] px-4 py-2 rounded-full bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary-hover active:bg-primary-hover shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Coba Studio OBS
          </Link>
        </div>

        {/* Mobile Menu Toggle (44px touch target per antislop-human / WCAG 2.5.5) */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-full text-stone-700 hover:text-stone-950 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer transition-colors"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={isMobileMenuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {isMobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer Overlay & Panel */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-xs z-40 md:hidden pointer-events-auto"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-navigation-drawer"
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={drawerTransition}
              className="absolute top-16 left-3 right-3 bg-white border border-stone-200/90 rounded-2xl shadow-xl p-4 space-y-3 z-50 md:hidden pointer-events-auto"
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi mobile"
            >
              <nav className="flex flex-col space-y-1">
                {NAV_LINKS.map((link) => {
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        'px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] flex items-center',
                        isActive
                          ? 'bg-primary-subtle text-primary font-bold'
                          : 'text-stone-700 hover:bg-stone-50 hover:text-stone-900'
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-2 border-t border-stone-100">
                <Link
                  href="/overlay/demo/customize"
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors shadow-xs"
                >
                  Coba Studio OBS
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
