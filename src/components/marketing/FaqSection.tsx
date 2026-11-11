'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { HelpCircle, ChevronDown } from 'lucide-react';
import { springs, reducedMotionTransition, useMotionSafe } from '@/lib/motion';
import { cn } from '@/lib/utils/cn';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_LIST: FaqItem[] = [
  {
    question: 'Apa itu Bantutip?',
    answer:
      'Bantutip adalah platform terpadu yang memfasilitasi dua bentuk kebaikan sekaligus: dukungan untuk kampanye sosial kemanusiaan melalui BantuCharity, dan apresiasi interaktif kepada kreator konten saat siaran langsung melalui BantuStreamer.',
  },
  {
    question: 'Apa perbedaan mendasar antara BantuCharity dan BantuStreamer?',
    answer:
      'BantuCharity difokuskan untuk inisiatif sosial dan kemanusiaan dengan sasaran penerima manfaat yang terukur (misalnya pendidikan anak, bantuan lansia, dan lingkungan). Sedangkan BantuStreamer dirancang untuk penonton yang ingin mengapresiasi kreator favorit saat live streaming melalui notifikasi interaktif di layar (Donation Alert) dan bilah target capaian siaran (Goal Meter). Keduanya bernaung di bawah ekosistem Bantutip.',
  },
  {
    question: 'Apakah saya harus menjadi streamer untuk menggunakan Bantutip?',
    answer:
      'Tidak harus. Jika Anda seorang donatur atau masyarakat yang ingin berbagi, Anda dapat langsung menjelajahi program sosial di BantuCharity atau memberikan tip apresiasi kepada kreator yang Anda sukai tanpa perlu memiliki channel siaran sendiri.',
  },
  {
    question: 'Apa itu OBS Studio dan bagaimana cara memasang overlay Bantutip?',
    answer:
      'OBS Studio adalah software siaran langsung dan rekaman video yang sangat populer digunakan oleh kreator konten. Untuk memasang overlay Bantutip, Anda cukup menyalin URL Browser Source dari Studio Kustomisasi Bantutip, lalu menambahkannya sebagai sumber "Browser" di OBS Studio dengan resolusi 1920x1080. Latar belakang widget otomatis transparan tanpa perlu konfigurasi teknis yang membingungkan.',
  },
  {
    question: 'Apakah widget notifikasi siaran dapat disesuaikan?',
    answer:
      'Sangat bisa. Melalui Studio Kustomisasi Bantutip, Anda bebas memilih tema tampilan (Klasik Hangat, Sunset Siaran, Kapsul Organik, Pita Selebrasi, Botanical Forest), mengatur warna aksen, menyesuaikan durasi kemunculan notifikasi (3 hingga 10 detik), mengaktifkan lonceng suara, hingga menggeser posisi peletakan widget langsung di kanvas 16:9.',
  },
  {
    question: 'Apakah tersedia fitur pengujian alert tanpa memotong saldo nyata?',
    answer:
      'Ya, pengujian notifikasi (Test Alert) adalah fitur bawaan di Studio Kustomisasi Bantutip. Fitur ini bekerja secara lokal menggunakan data tiruan (mock data) sehingga Anda dapat menguji tampilan animasi dan antrean notifikasi tanpa biaya sepeser pun dan tanpa transaksi finansial nyata.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);
  const { shouldReduce: shouldReduceMotion } = useMotionSafe();

  const toggleIndex = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-20 sm:py-28 max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
      {/* Header */}
      <div className="text-center space-y-4">
        <Badge variant="default" className="text-xs px-3 py-1 font-semibold">
          <HelpCircle className="w-3.5 h-3.5 mr-1 text-primary" />
          Tanya Jawab Pengguna
        </Badge>
        <h2 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
          Pertanyaan yang Sering Diajukan
        </h2>
        <p className="text-stone-600 text-base sm:text-lg leading-relaxed max-w-xl mx-auto font-normal">
          Penjelasan ringkas seputar ekosistem Bantutip, transparansi donasi, dan integrasi ramah pemula dengan OBS Studio.
        </p>
      </div>

      {/* Accordion List with Framer Motion Spring Dynamics */}
      <div className="space-y-3.5">
        {FAQ_LIST.map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={item.question}
              className={cn(
                'rounded-2xl transition-all overflow-hidden bg-card',
                isOpen
                  ? 'border border-primary/40 shadow-sm ring-1 ring-primary/20'
                  : 'border border-border/80 hover:border-stone-300 shadow-xs'
              )}
            >
              <button
                type="button"
                id={`faq-question-${index}`}
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${index}`}
                onClick={() => toggleIndex(index)}
                className="group w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 font-bold text-foreground text-base sm:text-lg hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-2xl cursor-pointer"
              >
                <span>{item.question}</span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={shouldReduceMotion ? reducedMotionTransition : springs.snappy}
                  className="flex-shrink-0"
                >
                  <ChevronDown
                    className={cn(
                      'w-5 h-5 transition-colors',
                      isOpen ? 'text-primary' : 'text-stone-400 group-hover:text-primary'
                    )}
                  />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`faq-answer-${index}`}
                    role="region"
                    aria-labelledby={`faq-question-${index}`}
                    initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={shouldReduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={shouldReduceMotion ? reducedMotionTransition : springs.gentle}
                    className="overflow-hidden"
                  >
                    <div className="px-5 sm:px-6 pb-6 pt-2 text-sm sm:text-base text-stone-600 leading-relaxed border-t border-border/60 font-normal">
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
