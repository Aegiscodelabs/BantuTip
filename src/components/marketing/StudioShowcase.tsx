'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Tv, Sparkles, ArrowRight, Volume2, VolumeX, Copy, Check } from 'lucide-react';
import { playAlertChime } from '@/features/overlay-builder/audio';
import { springs, useMotionSafe } from '@/lib/motion';
import { formatCurrencyIDR } from '@/lib/utils/format';

type ShowcaseTheme = 'warm' | 'sunset' | 'capsule';

export function StudioShowcase() {
  const { shouldReduce: shouldReduceMotion } = useMotionSafe();
  const [demoAlertActive, setDemoAlertActive] = React.useState(true);
  const [alertKey, setAlertKey] = React.useState(0);
  const [selectedTheme, setSelectedTheme] = React.useState<ShowcaseTheme>('warm');
  const [currentAmount, setCurrentAmount] = React.useState(3600000);
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [isCopied, setIsCopied] = React.useState(false);
  const [previewBg, setPreviewBg] = React.useState<'checkerboard' | 'game' | 'dark'>('checkerboard');

  const targetAmount = 5000000;
  const goalPercentage = Math.min(100, Math.round((currentAmount / targetAmount) * 100));

  const triggerShowcaseAlert = (bump = 50000) => {
    if (soundEnabled) {
      playAlertChime();
    }
    setDemoAlertActive(false);
    setCurrentAmount((prev) => (prev >= 4500000 ? 3600000 : prev + bump));

    setTimeout(() => {
      setAlertKey((k) => k + 1);
      setDemoAlertActive(true);
    }, 150);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText('http://localhost:3000/overlay/demo');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Ignore clipboard fail in test environments
    }
  };

  return (
    <section className="py-16 sm:py-24 bg-[#F5F2EB]/60 text-stone-900 relative overflow-hidden border-y border-stone-200/90">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 relative z-10">
        {/* Section Header */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <Badge variant="outline" className="text-primary bg-primary-subtle border-primary/20 text-xs px-3.5 py-1 font-semibold">
            <Tv className="w-3.5 h-3.5 mr-1.5 text-primary" />
            Fitur Unggulan Siaran
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-foreground">
            Studio Kustomisasi OBS yang <br className="hidden sm:inline" />
            <span className="text-primary">Dirancang untuk Siapa Saja.</span>
          </h2>
          <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
            Tidak perlu koding rumit. Atur warna tema, posisi peletakan di layar, dan uji notifikasi dalam hitungan detik. Cukup tempelkan satu URL transparan ke Browser Source OBS Studio.
          </p>
        </div>

        {/* Studio Showcase Container */}
        <div className="rounded-3xl border border-stone-200 bg-white shadow-xl p-5 sm:p-8 space-y-6">
          {/* Top Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
            {/* Theme Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-stone-500 mr-1">Preset Tema:</span>
              <button
                type="button"
                onClick={() => setSelectedTheme('warm')}
                className={`px-3.5 py-1.5 min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  selectedTheme === 'warm'
                    ? 'bg-amber-warm text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
                }`}
              >
                Klasik Hangat
              </button>
              <button
                type="button"
                onClick={() => setSelectedTheme('sunset')}
                className={`px-3.5 py-1.5 min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-streamer ${
                  selectedTheme === 'sunset'
                    ? 'bg-streamer text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
                }`}
              >
                Sunset Siaran
              </button>
              <button
                type="button"
                onClick={() => setSelectedTheme('capsule')}
                className={`px-3.5 py-1.5 min-h-[38px] rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  selectedTheme === 'capsule'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
                }`}
              >
                Kapsul Organik
              </button>
            </div>

            {/* Background Mode & Sound Controller */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewBg('checkerboard')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    previewBg === 'checkerboard' ? 'bg-white text-stone-900 shadow-2xs font-bold' : 'text-stone-600'
                  }`}
                >
                  Transparan
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBg('game')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    previewBg === 'game' ? 'bg-white text-stone-900 shadow-2xs font-bold' : 'text-stone-600'
                  }`}
                >
                  Game
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBg('dark')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    previewBg === 'dark' ? 'bg-white text-stone-900 shadow-2xs font-bold' : 'text-stone-600'
                  }`}
                >
                  Gelap
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 min-h-[38px] min-w-[38px] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
              </button>
            </div>
          </div>

          {/* 16:9 OBS Stage Canvas */}
          <div
            className={`relative w-full aspect-[16/9] max-h-[460px] rounded-2xl border border-stone-300 overflow-hidden flex flex-col justify-between p-6 sm:p-8 transition-colors select-none ${
              previewBg === 'checkerboard'
                ? 'bg-[#1e1b19] bg-[linear-gradient(45deg,#25211f_25%,transparent_25%),linear-gradient(-45deg,#25211f_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#25211f_75%),linear-gradient(-45deg,transparent_75%,#25211f_75%)] bg-[size:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px]'
                : previewBg === 'game'
                ? 'bg-gradient-to-br from-indigo-950 via-slate-900 to-stone-950'
                : 'bg-stone-950'
            }`}
          >
            {/* Top Canvas Bar Watermark */}
            <div className="flex justify-between items-center text-[11px] font-mono text-stone-400">
              <span className="bg-black/60 px-2.5 py-1 rounded-md border border-white/10 text-stone-300">
                1920 × 1080 (Output Siaran OBS)
              </span>
              <span className="bg-black/60 px-2 py-0.5 rounded text-[10px] text-emerald-400 font-bold border border-emerald-500/30">
                ● Live Ready
              </span>
            </div>

            {/* Donation Alert Floating on Stage */}
            <div className="flex justify-center items-center py-4">
              <AnimatePresence mode="wait">
                {demoAlertActive && (
                  <motion.div
                    key={`showcase-alert-${alertKey}-${selectedTheme}`}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: -16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={springs.bouncy}
                    className={`max-w-md w-full p-4 sm:p-5 text-center space-y-2 shadow-2xl ${
                      selectedTheme === 'warm'
                        ? 'bg-white text-stone-900 border-2 border-amber-300 rounded-2xl'
                        : selectedTheme === 'sunset'
                        ? 'bg-gradient-to-r from-indigo-900 to-purple-900 text-white border-2 border-indigo-400 rounded-2xl shadow-indigo-500/20'
                        : 'bg-white/95 text-stone-900 border-2 border-primary rounded-full px-6 py-4 shadow-primary/20'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span className={selectedTheme === 'sunset' ? 'text-indigo-200' : 'text-primary'}>
                        Apresiasi Masuk Siaran
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-extrabold">
                      Contoh Donatur mendonasikan{' '}
                      <span className={selectedTheme === 'sunset' ? 'text-amber-300' : 'text-primary font-black'}>
                        Rp 50.000
                      </span>
                    </h4>

                    <p
                      className={`text-xs italic leading-relaxed ${
                        selectedTheme === 'sunset' ? 'text-stone-200' : 'text-stone-600'
                      }`}
                    >
                      &ldquo;Semangat terus live-nya bang! Kontennya sangat menghibur dan bermanfaat.&rdquo;
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Stream Goal Bar on Stage */}
            <div className="max-w-md w-full mx-auto bg-stone-900/90 backdrop-blur-md border border-stone-700/80 rounded-xl p-3.5 space-y-1.5 text-white shadow-xl">
              <div className="flex justify-between items-baseline text-xs font-semibold">
                <span>Target: Upgrade Mikrofon Siaran</span>
                <span className="text-amber-400 font-mono font-bold">{goalPercentage}%</span>
              </div>
              <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden p-0.5">
                <motion.div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
                  initial={false}
                  animate={{ width: `${goalPercentage}%` }}
                  transition={springs.meter}
                />
              </div>
              <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                <span>{formatCurrencyIDR(currentAmount)} terkumpul</span>
                <span>Sasaran {formatCurrencyIDR(targetAmount)}</span>
              </div>
            </div>
          </div>

          {/* Quick Actions & Overlay Link Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {/* Quick Test Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-stone-600 mr-1">Uji Cepat:</span>
              <button
                type="button"
                onClick={() => triggerShowcaseAlert(10000)}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                +Rp 10.000
              </button>
              <button
                type="button"
                onClick={() => triggerShowcaseAlert(50000)}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                +Rp 50.000
              </button>
              <button
                type="button"
                onClick={() => triggerShowcaseAlert(100000)}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                +Rp 100.000
              </button>
            </div>

            {/* OBS Studio URL & Full Studio CTA */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold transition-colors cursor-pointer border border-stone-300"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'Tersalin!' : 'Salin URL OBS'}</span>
              </button>

              <Link
                href="/overlay/demo/customize"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary-hover shadow-xs transition-colors"
              >
                <span>Buka Studio Lengkap</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
