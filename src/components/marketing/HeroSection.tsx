'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useMotionSafe, gestures, springs, reducedMotionTransition } from '@/lib/motion';
import { formatCurrencyIDR } from '@/lib/utils/format';
import {
  Heart,
  Tv,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export function HeroSection() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { shouldReduce } = useMotionSafe();

  // Scroll wipe choreography
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  // Top-left card transforms (glides up and left)
  const tlX = useTransform(scrollYProgress, [0, 0.45], [0, -110]);
  const tlY = useTransform(scrollYProgress, [0, 0.45], [0, -70]);
  const tlOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const tlScale = useTransform(scrollYProgress, [0, 0.4], [1, 0.94]);

  // Top-right card transforms (glides up and right)
  const trX = useTransform(scrollYProgress, [0, 0.45], [0, 110]);
  const trY = useTransform(scrollYProgress, [0, 0.45], [0, -70]);
  const trOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const trScale = useTransform(scrollYProgress, [0, 0.4], [1, 0.94]);

  // Bottom-left card transforms (glides down and left)
  const blX = useTransform(scrollYProgress, [0, 0.5], [0, -90]);
  const blY = useTransform(scrollYProgress, [0, 0.5], [0, 80]);
  const blOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const blScale = useTransform(scrollYProgress, [0, 0.45], [1, 0.94]);

  // Bottom-right card transforms (glides down and right)
  const brX = useTransform(scrollYProgress, [0, 0.5], [0, 90]);
  const brY = useTransform(scrollYProgress, [0, 0.5], [0, 80]);
  const brOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const brScale = useTransform(scrollYProgress, [0, 0.45], [1, 0.94]);

  // Center-bottom activity card (glides straight down)
  const bcY = useTransform(scrollYProgress, [0, 0.35], [0, 50]);
  const bcOpacity = useTransform(scrollYProgress, [0, 0.32], [1, 0]);

  const activeSpring = shouldReduce ? reducedMotionTransition : springs.snappy;

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden pt-8 pb-16 sm:pt-14 sm:pb-28 border-b border-stone-200/80 bg-background"
    >
      {/* Background warm sunlit ambient glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[580px] bg-gradient-to-b from-primary-subtle/50 via-amber-subtle/30 to-transparent blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
        {/* ========================================================== */}
        {/* CENTERED HERO COLUMN (max-w 640px)                         */}
        {/* ========================================================== */}
        <div className="max-w-[640px] mx-auto text-center space-y-6 pt-4 pb-6 sm:py-10 z-10 relative">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-subtle text-foreground border border-border text-xs font-semibold shadow-2xs select-none">
              <Sparkles className="w-3.5 h-3.5 text-amber-warm flex-shrink-0" />
              <span>Satu Ekosistem Dukungan & Apresiasi</span>
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-foreground leading-[1.2] break-words">
            Dua cara nyata <br />
            mendukung kebaikan <br />
            <span className="text-primary font-black">dalam satu wadah.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed font-normal max-w-[560px] mx-auto">
            Bantu sesama melalui kampanye sosial di <strong>BantuCharity</strong>, dan apresiasi kreator favorit saat siaran langsung di <strong>BantuStreamer</strong>. Terbuka, ramah pemula, dan bermakna nyata.
          </p>

          {/* Dual Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <motion.div
              whileHover={!shouldReduce ? gestures.buttonHover : undefined}
              whileTap={!shouldReduce ? gestures.buttonTap : undefined}
              transition={activeSpring}
              className="w-full sm:w-auto"
            >
              <Link
                href="#pilih-jalur"
                className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <span>Jelajahi Dua Jalur</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </motion.div>

            <motion.div
              whileHover={!shouldReduce ? gestures.buttonHover : undefined}
              whileTap={!shouldReduce ? gestures.buttonTap : undefined}
              transition={activeSpring}
              className="w-full sm:w-auto"
            >
              <Link
                href="/app/streamer/obs"
                className="w-full sm:w-auto inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-white text-stone-900 border border-stone-300 font-semibold text-sm hover:bg-stone-50 hover:border-stone-400 shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2"
              >
                <Tv className="w-4 h-4 mr-2 text-streamer" />
                <span>Studio Kustomisasi OBS</span>
              </Link>
            </motion.div>
          </div>

          {/* Reassurance Badges */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-y-2 gap-x-5 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Tanpa Biaya Tersembunyi</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>Transparansi Jelas</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Tv className="w-4 h-4 text-streamer" />
              <span>Overlay OBS Siap Pakai</span>
            </span>
          </div>
        </div>

        {/* ========================================================== */}
        {/* DESKTOP FLOATING PERIMETER CARDS (Visible on xl screens)  */}
        {/* Coordinated initial entrance + scroll wipe via Motion      */}
        {/* ========================================================== */}
        <div className="hidden xl:block pointer-events-none" data-hero-floating-cards>
          {/* 1. TOP-LEFT CARD: BantuCharity Campaign Preview */}
          <motion.div
            style={
              shouldReduce
                ? undefined
                : { x: tlX, y: tlY, opacity: tlOpacity, scale: tlScale }
            }
            className="absolute top-10 -left-6 xl:left-4 pointer-events-auto z-20"
          >
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, x: -70, y: -30, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.12 }}
              className="w-[290px] p-4 rounded-2xl bg-white border border-[#F5D3CA] shadow-[0_8px_24px_rgba(232,117,91,0.12)] space-y-2.5 -rotate-2 hover:rotate-0 transition-transform duration-200"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-[#FFF4F1] text-charity border border-[#F5D3CA]">
                  <Heart className="w-3 h-3 fill-charity text-charity" />
                  <span>BantuCharity</span>
                </span>
                <span className="text-stone-400 font-medium">Sosial</span>
              </div>
              <div>
                <p className="text-xs font-bold text-stone-900 leading-snug line-clamp-1">
                  Bantuan Buku Siswa Pesisir
                </p>
                <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                  Pengadaan modul literasi 120 murid pulau
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-charity">
                    {formatCurrencyIDR(14250000)}
                  </span>
                  <span className="font-bold text-stone-800 font-mono">57%</span>
                </div>
                <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200">
                  <div className="h-full bg-gradient-to-r from-charity to-[#D46248] rounded-full w-[57%]" />
                </div>
                <div className="flex justify-between text-[10px] text-stone-400">
                  <span>48 donatur</span>
                  <span>Target: Rp 25 jt</span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 2. TOP-RIGHT CARD: Donation Alert Live Toast */}
          <motion.div
            style={
              shouldReduce
                ? undefined
                : { x: trX, y: trY, opacity: trOpacity, scale: trScale }
            }
            className="absolute top-8 -right-6 xl:right-4 pointer-events-auto z-20"
          >
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, x: 70, y: -30, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.22 }}
              className="w-[300px] p-4 rounded-2xl bg-white border border-amber-300/80 shadow-[0_8px_24px_rgba(217,119,6,0.12)] space-y-2 rotate-2 hover:rotate-0 transition-transform duration-200"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-subtle text-amber-950 border border-amber-300">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Apresiasi Masuk Live</span>
                </span>
                <span className="flex items-center gap-1 text-[10px] text-stone-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Baru saja
                </span>
              </div>
              <p className="text-xs font-bold text-stone-900 leading-tight">
                <span className="text-primary font-bold">Kawan Baik</span> mendonasikan{' '}
                <span className="text-streamer font-extrabold">Rp 50.000</span>
              </p>
              <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/70 text-[11px] text-stone-700 italic">
                &ldquo;Semangat live streaming-nya kak! Kontennya selalu menghibur.&rdquo;
              </div>
            </motion.div>
          </motion.div>

          {/* 3. BOTTOM-LEFT CARD: Campaign QRIS Card Demo */}
          <motion.div
            style={
              shouldReduce
                ? undefined
                : { x: blX, y: blY, opacity: blOpacity, scale: blScale }
            }
            className="absolute bottom-6 -left-4 xl:left-8 pointer-events-auto z-20"
          >
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, x: -60, y: 40, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.32 }}
              className="w-[270px] p-3.5 rounded-2xl bg-white border border-stone-200 shadow-[0_8px_24px_rgba(20,120,108,0.08)] space-y-2 rotate-1 hover:rotate-0 transition-transform duration-200"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-subtle text-amber-900 border border-amber-border text-[9px] font-bold tracking-tight">
                  <AlertCircle className="w-3 h-3 text-amber-600 flex-shrink-0" />
                  <span>QRIS DEMO: BUKAN PEMBAYARAN NYATA</span>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-stone-50 border border-stone-200 rounded-lg p-1 flex-shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full text-stone-900" aria-label="QR Dummy">
                    <rect width="100" height="100" fill="#FFFFFF" />
                    <rect x="10" y="10" width="28" height="28" fill="#17211D" />
                    <rect x="15" y="15" width="18" height="18" fill="#FFFFFF" />
                    <rect x="19" y="19" width="10" height="10" fill="#17211D" />
                    <rect x="62" y="10" width="28" height="28" fill="#17211D" />
                    <rect x="67" y="15" width="18" height="18" fill="#FFFFFF" />
                    <rect x="71" y="19" width="10" height="10" fill="#17211D" />
                    <rect x="10" y="62" width="28" height="28" fill="#17211D" />
                    <rect x="15" y="67" width="18" height="18" fill="#FFFFFF" />
                    <rect x="19" y="71" width="10" height="10" fill="#17211D" />
                    <rect x="45" y="45" width="10" height="10" fill="#14786C" />
                    <rect x="62" y="62" width="12" height="12" fill="#17211D" />
                    <rect x="78" y="78" width="12" height="12" fill="#17211D" />
                  </svg>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold text-stone-900 leading-tight">
                    Bantu Tanggap Banjir
                  </p>
                  <p className="text-[10px] text-stone-500">Scan saat siaran berlangsung</p>
                  <span className="text-[10px] font-semibold text-charity">Inisiatif Terverifikasi</span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 4. BOTTOM-RIGHT CARD: Stream Donation Goal Meter */}
          <motion.div
            style={
              shouldReduce
                ? undefined
                : { x: brX, y: brY, opacity: brOpacity, scale: brScale }
            }
            className="absolute bottom-6 -right-4 xl:right-8 pointer-events-auto z-20"
          >
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, x: 60, y: 40, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.42 }}
              className="w-[280px] p-4 rounded-2xl bg-white border border-[#DCD4F8] shadow-[0_8px_24px_rgba(116,89,216,0.1)] space-y-2.5 -rotate-1 hover:rotate-0 transition-transform duration-200"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold bg-[#F2EEFF] text-streamer border border-[#DCD4F8]">
                  <Tv className="w-3 h-3 text-streamer" />
                  <span>BantuStreamer: Goal</span>
                </span>
                <span className="font-bold text-streamer font-mono">72%</span>
              </div>
              <div>
                <p className="text-xs font-bold text-stone-900">Target Upgrade Mikrofon</p>
              </div>
              <div className="space-y-1">
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200">
                  <div className="h-full bg-streamer rounded-full w-[72%]" />
                </div>
                <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                  <span>{formatCurrencyIDR(3600000)} terkumpul</span>
                  <span>Target: Rp 5 jt</span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* 5. CENTER-BOTTOM CARD: Recent Support Notification Stack */}
          <motion.div
            style={
              shouldReduce
                ? undefined
                : { y: bcY, opacity: bcOpacity }
            }
            className="absolute -bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto z-10"
          >
            <motion.div
              initial={shouldReduce ? false : { opacity: 0, y: 35, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 22, stiffness: 120, delay: 0.52 }}
              className="px-4 py-2 rounded-full bg-white/95 backdrop-blur-md border border-stone-200 shadow-md inline-flex items-center gap-3 text-xs"
            >
              <span className="flex items-center gap-1.5 font-semibold text-stone-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Dukungan Terkini:</span>
              </span>
              <span className="text-stone-600 truncate max-w-[280px]">
                Siti R. (Rp 25.000) • Aris K. (Rp 100.000) • Dian P. (Rp 50.000)
              </span>
            </motion.div>
          </motion.div>
        </div>

        {/* ========================================================== */}
        {/* MOBILE RESPONSIVE SHOWCASE CARDS (Visible on < lg screens) */}
        {/* Neatly stacked in grid with zero horizontal overflow      */}
        {/* ========================================================== */}
        <div className="lg:hidden mt-4 pt-6 border-t border-stone-200/80 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 text-center">
            Pratinjau Nyata Ekosistem Bantutip
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            {/* Mobile Card 1: BantuCharity */}
            <div className="p-4 rounded-xl bg-white border border-[#F5D3CA] shadow-2xs space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-[#FFF4F1] text-charity border border-[#F5D3CA]">
                  <Heart className="w-3 h-3 fill-charity text-charity" />
                  <span>BantuCharity</span>
                </span>
                <span className="font-mono text-xs font-bold text-stone-800">57%</span>
              </div>
              <p className="text-xs font-bold text-stone-900">Bantuan Buku Siswa Pesisir</p>
              <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden border border-stone-200">
                <div className="h-full bg-charity rounded-full w-[57%]" />
              </div>
              <div className="flex justify-between text-[10px] text-stone-500">
                <span>{formatCurrencyIDR(14250000)}</span>
                <span>Target: Rp 25 jt</span>
              </div>
            </div>

            {/* Mobile Card 2: BantuStreamer Alert */}
            <div className="p-4 rounded-xl bg-white border border-amber-300/80 shadow-2xs space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-subtle text-amber-950 border border-amber-300">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Apresiasi Masuk Live</span>
                </span>
                <span className="text-[10px] text-stone-400">Live OBS</span>
              </div>
              <p className="text-xs font-bold text-stone-900">
                <span className="text-primary">Kawan Baik</span> mendonasikan{' '}
                <span className="text-streamer">Rp 50.000</span>
              </p>
              <p className="text-[11px] text-stone-600 italic bg-amber-50/70 p-1.5 rounded border border-amber-200/70 line-clamp-1">
                &ldquo;Semangat live streaming-nya kak!&rdquo;
              </p>
            </div>

            {/* Mobile Card 3: QRIS Demo */}
            <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-2xs space-y-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-subtle text-amber-900 border border-amber-border text-[9px] font-bold">
                <AlertCircle className="w-3 h-3 text-amber-600 flex-shrink-0" />
                <span>QRIS DEMO: BUKAN PEMBAYARAN NYATA</span>
              </span>
              <p className="text-xs font-bold text-stone-900">Bantu Tanggap Banjir</p>
              <p className="text-[11px] text-stone-500">
                Widget QRIS untuk ajakan donasi amal langsung di layar siaran.
              </p>
            </div>

            {/* Mobile Card 4: Goal Meter */}
            <div className="p-4 rounded-xl bg-white border border-[#DCD4F8] shadow-2xs space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-[#F2EEFF] text-streamer border border-[#DCD4F8]">
                  <Tv className="w-3 h-3 text-streamer" />
                  <span>Goal Siaran</span>
                </span>
                <span className="font-mono text-xs font-bold text-streamer">72%</span>
              </div>
              <p className="text-xs font-bold text-stone-900">Target Upgrade Mikrofon</p>
              <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden border border-stone-200">
                <div className="h-full bg-streamer rounded-full w-[72%]" />
              </div>
              <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                <span>{formatCurrencyIDR(3600000)}</span>
                <span>Target: Rp 5 jt</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
