'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Heart, Tv, ArrowRight, Sparkles, RotateCcw } from 'lucide-react';
import { springs, gestures, useMotionSafe } from '@/lib/motion';
import { playAlertChime } from '@/features/overlay-builder/audio';

export function CampaignSection() {
  const { shouldReduce: shouldReduceMotion } = useMotionSafe();
  const [streamerAlertKey, setStreamerAlertKey] = React.useState(0);
  const [isAlertVisible, setIsAlertVisible] = React.useState(true);

  const triggerStreamerAlert = () => {
    playAlertChime();
    setIsAlertVisible(false);
    setTimeout(() => {
      setStreamerAlertKey((k) => k + 1);
      setIsAlertVisible(true);
    }, 150);
  };

  return (
    <section id="pilih-jalur" className="py-16 sm:py-24 space-y-20 max-w-6xl mx-auto px-4 sm:px-6">
      {/* Section Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <Badge variant="default" className="text-xs px-3.5 py-1 font-bold">
          Dua Jalur Kebaikan Bantutip
        </Badge>
        <h2 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
          Pilih Jalur yang Ingin Anda Hidupkan
        </h2>
        <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
          Setiap niat baik memiliki saluran yang tepat. Bantu sesama melalui program sosial kemanusiaan, atau beri apresiasi langsung kepada kreator yang mewarnai siaran Anda.
        </p>
      </div>

      {/* 1. BANTUCHARITY IMMERSIVE EXPERIENCE (Story on Left, Showcase on Right) */}
      <motion.div
        whileHover={shouldReduceMotion ? undefined : gestures.cardHover}
        transition={springs.gentle}
        className="rounded-3xl border border-[#F5D3CA] bg-[#FFF8F6] p-6 sm:p-12 shadow-[0_4px_24px_rgba(158,28,54,0.06)] space-y-8 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[#FFF4F1]/60 blur-2xl" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Story Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFF4F1] text-charity text-xs font-bold border border-[#F5D3CA]">
              <Heart className="w-3.5 h-3.5 fill-charity text-charity" />
              <span>BantuCharity: Inisiatif Sosial & Kemanusiaan</span>
            </div>

            <h3 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-snug">
              Sedikit bantuan bisa membawa <span className="text-charity">perubahan besar.</span>
            </h3>

            <p className="text-stone-600 text-base leading-relaxed">
              BantuCharity dirancang untuk aksi sosial yang berorientasi pada hasil nyata bagi penerima manfaat. Kami menghubungkan donatur yang berhati mulia dengan program pendidikan anak, bantuan lansia, hingga pelestarian lingkungan tanpa klaim berlebihan.
            </p>

            {/* 3 Impact Pillars */}
            <div className="grid sm:grid-cols-3 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-white/95 border border-[#F5D3CA]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">Penerima Jelas</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Fokus pada kebutuhan spesifik yang dapat dirasakan langsung oleh masyarakat.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/95 border border-[#F5D3CA]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">Kabar Terbuka</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Laporan rekapitulasi bantuan dibagikan berkala kepada seluruh donatur.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/95 border border-[#F5D3CA]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">Donasi Ringan</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Bebas berpartisipasi dengan nominal berapa pun sesuai kemampuan sukarela.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/charity/air-bersih-untuk-sumba"
                className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 rounded-xl bg-charity text-white font-bold text-sm hover:bg-charity-hover transition-colors shadow-xs"
              >
                <span>Jelajahi Misi BantuCharity</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </div>
          </div>

          {/* Interactive Visual Showcase (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl p-6 bg-white border border-[#F5D3CA] shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <span className="text-xs font-bold text-charity bg-[#FFF4F1] px-2.5 py-0.5 rounded-full border border-[#F5D3CA]/60">
                  Contoh Kampanye Aktif
                </span>
                <span className="text-xs text-stone-500 font-medium">Pendidikan</span>
              </div>

              <h4 className="text-base font-bold text-foreground leading-snug">
                Penyediaan Buku & Paket Belajar Anak Pesisir
              </h4>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-stone-600">Terkumpul: <strong className="text-foreground">Rp 14.250.000</strong></span>
                  <span className="text-charity font-bold font-mono">57%</span>
                </div>
                <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200/80">
                  <div className="h-full bg-charity rounded-full" style={{ width: '57%' }} />
                </div>
                <div className="flex justify-between text-[11px] text-stone-500 font-mono">
                  <span>Target Rp 25.000.000</span>
                  <span>48 Donatur Terlibat</span>
                </div>
              </div>

              {/* Tangible impact breakdown */}
              <div className="p-3.5 bg-[#FFF4F1]/70 rounded-xl border border-[#F5D3CA] space-y-1.5 text-xs text-foreground">
                <span className="font-bold text-charity block text-[11px] uppercase tracking-wide">
                  Arti Kontribusi Anda:
                </span>
                <p>• <strong>Rp 25.000:</strong> 1 Paket Alat Tulis Lengkap</p>
                <p>• <strong>Rp 50.000:</strong> 2 Buku Cerita & Pengetahuan Bergambar</p>
                <p>• <strong>Rp 100.000:</strong> Meja Belajar Lipat Portabel</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 2. BANTUSTREAMER IMMERSIVE EXPERIENCE (Alternating: Showcase on Left, Story on Right) */}
      <motion.div
        whileHover={shouldReduceMotion ? undefined : gestures.cardHover}
        transition={springs.gentle}
        className="rounded-3xl border border-[#D8D0F5] bg-[#FAF9FE] p-6 sm:p-12 text-foreground shadow-[0_4px_24px_rgba(67,56,202,0.06)] space-y-8 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-[#F4F1FD]/60 blur-2xl" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Interactive Stream Mockup (5 cols, on left for desktop alternating rhythm) */}
          <div className="lg:col-span-5 space-y-4 lg:order-first order-last">
            <div className="rounded-2xl p-5 bg-[#221E1D] border border-stone-800 shadow-xl space-y-3.5">
              <div className="flex justify-between items-center text-[11px] font-mono text-stone-400 pb-2 border-b border-stone-800">
                <span className="text-stone-300 font-medium">Layar Siaran Game & Kreatif</span>
                <motion.button
                  type="button"
                  onClick={triggerStreamerAlert}
                  whileHover={!shouldReduceMotion ? { scale: 1.05 } : undefined}
                  whileTap={!shouldReduceMotion ? { scale: 0.95 } : undefined}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-streamer text-white text-[11px] font-bold hover:bg-streamer-hover transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Uji Alert</span>
                </motion.button>
              </div>

              {/* Simulated Floating Alert */}
              <AnimatePresence mode="wait">
                {isAlertVisible && (
                  <motion.div
                    key={`campaign-alert-${streamerAlertKey}`}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={springs.bouncy}
                    className="p-4 rounded-xl bg-white text-stone-900 shadow-lg border border-[#D8D0F5] text-center space-y-1.5"
                  >
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F4F1FD] text-streamer border border-[#D8D0F5]">
                      <Sparkles className="w-3 h-3 text-streamer" />
                      <span>Apresiasi Masuk Live</span>
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-stone-900">
                      <span className="text-primary font-semibold">Rizky StreamFan</span> mendonasikan <span className="text-streamer font-bold">Rp 75.000</span>
                    </p>
                    <p className="text-xs text-stone-600 italic bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                      &ldquo;Kontennya selalu menghibur sehabis kerja. Semangat terus bang!&rdquo;
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Simulated Goal Bar */}
              <div className="p-3.5 rounded-xl bg-stone-900/90 border border-stone-800 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-stone-200">
                  <span>Target: Kursi Siaran Ergonomis</span>
                  <span className="text-amber-warm font-mono font-bold">68%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden p-0.5">
                  <div className="h-full bg-amber-warm rounded-full" style={{ width: '68%' }} />
                </div>
                <div className="flex justify-between text-[11px] text-stone-400 font-mono">
                  <span>Rp 3.400.000 terkumpul</span>
                  <span>Target Rp 5.000.000</span>
                </div>
              </div>
            </div>
          </div>

          {/* Story Column (7 cols, on right for desktop alternating rhythm) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F4F1FD] text-streamer text-xs font-bold border border-[#D8D0F5]">
              <Tv className="w-3.5 h-3.5 text-streamer" />
              <span>BantuStreamer: Apresiasi & Interaksi Siaran</span>
            </div>

            <h3 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-snug">
              Setiap dukungan membuat kreator <span className="text-streamer">terus berkarya.</span>
            </h3>

            <p className="text-stone-600 text-base leading-relaxed">
              BantuStreamer memberikan pengalaman interaksi dua arah yang hidup antara streamer dan pemirsa. Kirim pesan apresiasi yang langsung muncul di layar, semarakkan siaran dengan lonceng notifikasi, dan dukung target capaian bersama di OBS Studio.
            </p>

            {/* 3 Streamer Pillars */}
            <div className="grid sm:grid-cols-3 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-white border border-[#D8D0F5]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">Donation Alert</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Notifikasi popup interaktif dengan nama, nominal, dan pesan donatur.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#D8D0F5]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">Stream Goal</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Bilah target capaian siaran yang memotivasi komunitas pendukung.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#D8D0F5]/80 shadow-xs space-y-1">
                <span className="font-bold text-foreground text-sm block">OBS Siap Pakai</span>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Cukup salin tautan Browser Source transparan tanpa plugin berat.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/streamers/rakalive"
                className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 rounded-xl bg-streamer text-white font-bold text-sm hover:bg-streamer-hover transition-colors shadow-xs"
              >
                <span>Pelajari Fitur BantuStreamer</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link
                href="/app/streamer/obs"
                className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 rounded-xl bg-white text-stone-900 border border-stone-300 font-bold text-sm hover:bg-stone-50 transition-colors shadow-xs"
              >
                <span>Coba Kustomisasi OBS</span>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
