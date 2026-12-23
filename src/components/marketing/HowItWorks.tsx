'use client';

import * as React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Heart, Tv } from 'lucide-react';
import { springs, gestures } from '@/lib/motion/tokens';

export function HowItWorks() {
  const [activeTab, setActiveTab] = React.useState<'charity' | 'streamer'>('charity');
  const shouldReduceMotion = useReducedMotion();

  const charitySteps = [
    {
      step: '01',
      title: 'Pilih Misi Kemanusiaan',
      detail:
        'Telusuri daftar program sosial yang aktif di BantuCharity. Pelajari tujuan bantuan, target nominal, serta siapa saja yang akan menerima manfaat secara transparan.',
      highlight: 'Objektif Jelas & Terukur',
    },
    {
      step: '02',
      title: 'Salurkan Dukungan Sukarela',
      detail:
        'Tentukan nominal yang ingin Anda kontribusikan. Tuliskan pesan dan doa hangat bagi penggerak inisiatif untuk memberikan dorongan moril yang berarti.',
      highlight: 'Mulai dari Rp 10.000',
    },
    {
      step: '03',
      title: 'Pantau Perkembangan & Dampak',
      detail:
        'Akumulasi dukungan dapat dipantau seketika melalui halaman kampanye. Kabar penyaluran bantuan dan foto kegiatan dibagikan secara berkala kepada seluruh donatur.',
      highlight: 'Laporan Perkembangan Terbuka',
    },
  ];

  const streamerSteps = [
    {
      step: '01',
      title: 'Kustomisasi Tampilan di Studio',
      detail:
        'Pilih gaya tema, atur warna aksen, dan sesuaikan durasi notifikasi (Donation Alert) serta sasaran capaian (Stream Goal) melalui Studio Kustomisasi Bantutip.',
      highlight: 'Pratinjau Langsung 16:9',
    },
    {
      step: '02',
      title: 'Pasang URL ke OBS Studio',
      detail:
        'Salin tautan Browser Source transparan Anda, tambahkan sebagai sumber baru di OBS Studio dengan ukuran 1920x1080. Latar otomatis transparan menyatu dengan gameplay.',
      highlight: 'Tanpa Plugin Tambahan',
    },
    {
      step: '03',
      title: 'Sambut Apresiasi Penonton',
      detail:
        'Setiap donasi yang dikirimkan pemirsa langsung memicu notifikasi visual interaktif dengan bunyi lonceng yang menyenangkan, otomatis mengantre rapi tanpa tertimpa.',
      highlight: 'Antrean Cerdas & Lonceng Audio',
    },
  ];

  const currentSteps = activeTab === 'charity' ? charitySteps : streamerSteps;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: shouldReduceMotion
        ? { duration: 0.15 }
        : {
            staggerChildren: 0.08,
            delayChildren: 0.04,
          },
    },
    exit: {
      opacity: 0,
      transition: { duration: 0.15 },
    },
  };

  const itemVariants = {
    hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: shouldReduceMotion ? { duration: 0.15 } : springs.gentle,
    },
  };

  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F5] border-y border-stone-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <Badge variant="default" className="text-xs px-3.5 py-1 font-bold">
            Alur Penggunaan Praktis
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
            Bagaimana Bantutip Bekerja?
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Pengalaman yang dirancang mudah dipahami bagi siapa saja, baik donatur inisiatif sosial maupun kreator siaran langsung.
          </p>

          {/* Sliding Indicator Tab Selector */}
          <div className="inline-flex p-1.5 rounded-2xl bg-[#E2DBD0]/50 border border-stone-300/80 max-w-md w-full mx-auto relative">
            <button
              type="button"
              onClick={() => setActiveTab('charity')}
              className={`relative z-10 flex-1 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'charity'
                  ? 'text-charity'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {activeTab === 'charity' && (
                <motion.div
                  layoutId="howitworks-active-tab"
                  transition={springs.snappy}
                  className="absolute inset-0 bg-white rounded-xl shadow-xs border border-stone-200/80 z-[-1]"
                />
              )}
              <Heart className="w-4 h-4 fill-charity text-charity" />
              <span>Alur BantuCharity</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('streamer')}
              className={`relative z-10 flex-1 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'streamer'
                  ? 'text-streamer'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {activeTab === 'streamer' && (
                <motion.div
                  layoutId="howitworks-active-tab"
                  transition={springs.snappy}
                  className="absolute inset-0 bg-white rounded-xl shadow-xs border border-stone-200/80 z-[-1]"
                />
              )}
              <Tv className="w-4 h-4 text-streamer" />
              <span>Alur BantuStreamer</span>
            </button>
          </div>
        </div>

        {/* Steps Grid with Staggered Entrances */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid sm:grid-cols-3 gap-6"
          >
            {currentSteps.map((step) => (
              <motion.div
                key={step.step}
                variants={itemVariants}
                whileHover={shouldReduceMotion ? undefined : gestures.cardHover}
                transition={springs.gentle}
                className="bg-card rounded-2xl p-6 sm:p-7 border border-stone-200/90 shadow-[0_1px_3px_rgba(28,25,23,0.04),0_6px_16px_rgba(28,25,23,0.03)] hover:border-stone-300 transition-colors flex flex-col justify-between space-y-4 relative overflow-hidden"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-2xl font-extrabold font-mono ${
                        activeTab === 'charity' ? 'text-charity' : 'text-streamer'
                      }`}
                    >
                      {step.step}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        activeTab === 'charity'
                          ? 'bg-[#FFF4F1] text-charity border-[#F5D3CA]'
                          : 'bg-[#F4F1FD] text-streamer border-[#D8D0F5]'
                      }`}
                    >
                      {step.highlight}
                    </span>
                  </div>

                  <h3 className="font-bold text-lg text-foreground tracking-tight">
                    {step.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
